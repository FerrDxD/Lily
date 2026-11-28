import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  saveMessage,
  getHistory,
  getFacts,
  getSummaries,
  getUnsummarizedCount,
  getLastFactJobCreatedAt,
  getMessageCountSince,
  consumeQuota,
} from '@/lib/db/queries';
import { loadActivePersona } from '@/lib/persona/active';
import { NIMChatModel, ChatError } from '@/lib/model/nim';
import { NIMEmbedder } from '@/lib/model/embed';
import { retrieve, RetrievedMessage } from '@/lib/memory/retrieve';
import { assembleContext } from '@/lib/memory/context';
import { enqueueJob, processPendingJobs } from '@/lib/memory/jobs';

const bodySchema = z.object({
  message: z.string().min(1).max(4000),
});

const MAX_CONTEXT_MESSAGES = 20;
const SUMMARIZE_EVERY = 30;
const FACTS_EVERY = 20;
const RATE_LIMIT_MAX = 60;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;

function sse(data: unknown): string {
  return `data: ${JSON.stringify(data)}\n\n`;
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  }

  const parse = bodySchema.safeParse(body);
  if (!parse.success) {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  }

  const userMessage = parse.data.message;

  // Kuota 60 pesan/jam dijaga di DB, bukan memori proses (serverless tanpa state).
  if (!(await consumeQuota('chat', RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS))) {
    return new Response(
      sse({
        type: 'error',
        code: 'RATE_LIMIT',
        retryable: true,
        message: 'cepat sekali. tunggu sebentar, lalu coba lagi ya.',
      }),
      { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' } }
    );
  }

  const embedder = new NIMEmbedder();
  const model = new NIMChatModel();

  // 1. Simpan pesan user + embed (passage) SEBELUM memanggil model.
  let userRow;
  try {
    const [embedding] = await embedder.embed([userMessage], 'passage');
    userRow = await saveMessage('user', userMessage, embedding);
  } catch {
    return NextResponse.json({ error: 'storage' }, { status: 500 });
  }

  // 2. Riwayat terbaru, fakta, ringkasan, persona aktif.
  const [recent, facts, summaries, persona] = await Promise.all([
    getHistory({ limit: MAX_CONTEXT_MESSAGES }),
    getFacts(40),
    getSummaries(3),
    loadActivePersona(),
  ]);

  // 3. Retrieval pesan lama relevan terhadap pesan user (dedup vs recent).
  let retrieval: RetrievedMessage[] = [];
  try {
    retrieval = await retrieve(embedder, userMessage, { matchCount: 8, minScore: 0.35 });
    const recentIds = new Set(recent.map((m) => m.id));
    retrieval = retrieval.filter((r) => !recentIds.has(r.id));
  } catch {
    retrieval = []; // retrieval gagal tidak boleh memblokir obrolan
  }

  // 4. Rangkit konteks.
  const { system, messages } = assembleContext({
    persona,
    facts: facts.map((f) => ({ key: f.key, value: f.value })),
    summaries: summaries.map((s) => ({ content: s.content })),
    retrieval: retrieval.map((r) => ({ content: r.content })),
    recent: recent.map((m) => ({ role: m.role, content: m.content })),
    userMessage,
  });

  const chatMessages = [
    { role: 'system' as const, content: system },
    ...messages.map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
  ];

  const encoder = new TextEncoder();
  const stream = new TransformStream<Uint8Array>();
  const writer = stream.writable.getWriter();

  let accumulated = '';
  const writeEvent = (data: unknown) => writer.write(encoder.encode(sse(data)));

  (async () => {
    try {
      for await (const delta of model.stream(chatMessages)) {
        accumulated += delta;
        await writeEvent({ type: 'delta', text: delta });
      }

      // Simpan balasan + embed saat selesai.
      if (accumulated.trim()) {
        try {
          const [embedding] = await embedder.embed([accumulated], 'passage');
          await saveMessage('assistant', accumulated, embedding);
        } catch {
          // gagal menyimpan balasan — pesan user tetap tersimpan
        }
      }

      await writeEvent({ type: 'done', messageId: userRow.id });
    } catch (err: unknown) {
      // Simpan bagian yang sudah ter-stream bila stream terputus.
      if (accumulated.trim()) {
        try {
          const [embedding] = await embedder.embed([accumulated], 'passage');
          await saveMessage('assistant', accumulated, embedding);
        } catch {
          // biarkan
        }
      }

      if (err instanceof ChatError) {
        await writeEvent({
          type: 'error',
          code: err.code,
          retryable: err.retryable,
          message: err.message,
        });
      } else {
        await writeEvent({
          type: 'error',
          code: 'MODEL',
          retryable: false,
          message: 'Model gagal merespons',
        });
      }
    } finally {
      // 5. Enqueue job memori setelah balasan selesai.
      try {
        const unsummarized = await getUnsummarizedCount();
        if (unsummarized >= SUMMARIZE_EVERY) {
          await enqueueJob('summarize');
        }

        const lastFactJob = await getLastFactJobCreatedAt();
        if (!lastFactJob) {
          await enqueueJob('facts');
        } else {
          const since = await getMessageCountSince(lastFactJob);
          if (since >= FACTS_EVERY) {
            await enqueueJob('facts');
          }
        }

        // Proses job pending di latar belakang.
        await processPendingJobs({
          summarize: (msgs) =>
            import('@/lib/memory/summarize').then((m) =>
              m.summarizeMessages(model, msgs)
            ),
          extractFacts: (msgs) =>
            import('@/lib/memory/facts').then((m) => m.extractFacts(model, msgs)),
          getHistory: (limit) => getHistory({ limit }),
          upsertFact: (key, value) =>
            import('@/lib/db/queries').then((m) => m.upsertFact(key, value)),
          saveSummary: (content, coversUntil) =>
            import('@/lib/db/queries').then((m) =>
              m.saveSummary(content, coversUntil)
            ),
        });
      } catch {
        // gagal memproses job memori tidak boleh memblokir balasan
      }

      await writer.close();
    }
  })();

  return new Response(stream.readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
