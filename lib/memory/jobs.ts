import 'server-only';

import { supabaseAdmin } from '../db/client';

export type MemoryJob = {
  id: string;
  kind: string;
  status: 'pending' | 'running' | 'done' | 'failed';
  attempts: number;
  last_error: string | null;
  created_at: string;
};

export async function enqueueJob(kind: string): Promise<string> {
  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from('memory_jobs')
    .insert({ kind, status: 'pending' })
    .select('id')
    .single();

  if (error) {
    throw new Error(`Gagal enqueue job: ${error.message}`);
  }

  return data.id;
}

/** Mencatat job yang gagal di luar pemroses (mis. embedding gagal),
 *  supaya kegagalan tetap terlihat di /memory dan tidak senyap. */
export async function recordFailedJob(kind: string, message: string): Promise<void> {
  const sb = supabaseAdmin();
  await sb
    .from('memory_jobs')
    .insert({ kind, status: 'failed', attempts: 1, last_error: message });
}

export async function getJobs(): Promise<MemoryJob[]> {
  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from('memory_jobs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    throw new Error(`Gagal memuat job: ${error.message}`);
  }

  return (data ?? []).map((row: Record<string, unknown>) => ({
    id: String(row.id),
    kind: String(row.kind),
    status: row.status as MemoryJob['status'],
    attempts: Number(row.attempts),
    last_error: row.last_error as string | null,
    created_at: String(row.created_at),
  }));
}

export async function getPendingJobs(): Promise<MemoryJob[]> {
  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from('memory_jobs')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(`Gagal memuat job pending: ${error.message}`);
  }

  return (data ?? [])
    .filter(
      (row: Record<string, unknown>) =>
        row.status === 'pending' ||
        (row.status === 'failed' && (Number(row.attempts) ?? 0) < 3)
    )
    .map((row: Record<string, unknown>) => ({
      id: String(row.id),
      kind: String(row.kind),
      status: row.status as MemoryJob['status'],
      attempts: Number(row.attempts),
      last_error: row.last_error as string | null,
      created_at: String(row.created_at),
    }));
}

export async function markJobRunning(id: string): Promise<void> {
  const sb = supabaseAdmin();
  const { error } = await sb.from('memory_jobs').update({ status: 'running' }).eq('id', id);

  if (error) {
    throw new Error(`Gagal tandai job berjalan: ${error.message}`);
  }
}

export async function markJobDone(id: string): Promise<void> {
  const sb = supabaseAdmin();
  const { error } = await sb.from('memory_jobs').update({ status: 'done' }).eq('id', id);

  if (error) {
    throw new Error(`Gagal tandai job selesai: ${error.message}`);
  }
}

export async function markJobFailed(id: string, errorMsg: string): Promise<void> {
  const sb = supabaseAdmin();
  const { data: job } = await sb.from('memory_jobs').select('attempts').eq('id', id).single();
  const attempts = (job?.attempts ?? 0) + 1;

  const { error } = await sb
    .from('memory_jobs')
    .update({ status: 'failed', attempts, last_error: errorMsg })
    .eq('id', id);

  if (error) {
    throw new Error(`Gagal tandai job gagal: ${error.message}`);
  }
}

export type ProcessJobsDeps = {
  summarize: (messages: { role: string; content: string }[]) => Promise<string>;
  extractFacts: (messages: { role: string; content: string }[]) => Promise<{ key: string; value: string }[]>;
  getHistory: (limit: number) => Promise<{ role: string; content: string }[]>;
  upsertFact: (key: string, value: string) => Promise<void>;
  saveSummary: (content: string, coversUntil: string) => Promise<void>;
};

export async function processPendingJobs(deps: ProcessJobsDeps): Promise<void> {
  const jobs = await getPendingJobs();

  for (const job of jobs) {
    await markJobRunning(job.id);

    try {
      if (job.kind === 'summarize') {
        const history = await deps.getHistory(200);
        const summary = await deps.summarize(history);
        await deps.saveSummary(summary, new Date().toISOString());
        await markJobDone(job.id);
      } else if (job.kind === 'facts') {
        const history = await deps.getHistory(200);
        const facts = await deps.extractFacts(history);
        for (const f of facts) {
          await deps.upsertFact(f.key, f.value);
        }
        await markJobDone(job.id);
      }
      // Job 'embed' tidak diproses di sini: embedding dilakukan inline di
      // route chat, dan kegagalannya hanya dicatat agar terlihat di /memory.
    } catch (err: unknown) {
      await markJobFailed(job.id, err instanceof Error ? err.message : String(err));
    }
  }
}
