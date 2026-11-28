import { NextResponse } from 'next/server';
import { z } from 'zod';
import { saveMessage, getHistory } from '@/lib/db/queries';
import { loadPersonaSeed } from '@/lib/persona/seed';
import { NIMChatModel, ChatError } from '@/lib/model/nim';

const bodySchema = z.object({
  message: z.string().min(1).max(4000),
});

const MAX_CONTEXT_MESSAGES = 20;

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

  // Simpan pesan user SEBELUM memanggil model, agar input tidak hilang walau model gagal.
  let userRow;
  try {
    userRow = await saveMessage('user', userMessage);
  } catch {
    return NextResponse.json({ error: 'storage' }, { status: 500 });
  }

  const history = await getHistory({ limit: MAX_CONTEXT_MESSAGES });
  const persona = await loadPersonaSeed();

  const messages = [
    { role: 'system' as const, content: persona },
    ...history.map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
    { role: 'user' as const, content: userMessage },
  ];

  const model = new NIMChatModel();
  const encoder = new TextEncoder();

  const stream = new TransformStream<Uint8Array>();
  const writer = stream.writable.getWriter();

  let accumulated = '';

  const writeEvent = (data: unknown) => writer.write(encoder.encode(sse(data)));

  (async () => {
    try {
      for await (const delta of model.stream(messages)) {
        accumulated += delta;
        await writeEvent({ type: 'delta', text: delta });
      }

      if (accumulated.trim()) {
        try {
          await saveMessage('assistant', accumulated);
        } catch {
          // gagal menyimpan balasan — tidak mengabaikan pesan user (sudah tersimpan)
        }
      }

      await writeEvent({ type: 'done', messageId: userRow.id });
    } catch (err: unknown) {
      // Simpan bagian yang sudah ter-stream bila stream terputus.
      if (accumulated.trim()) {
        try {
          await saveMessage('assistant', accumulated);
        } catch {
          // biarkan
        }
      }

      if (err instanceof ChatError) {
        await writeEvent({ type: 'error', code: err.code, retryable: err.retryable, message: err.message });
      } else {
        await writeEvent({ type: 'error', code: 'MODEL', retryable: false, message: 'Model gagal merespons' });
      }
    } finally {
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
