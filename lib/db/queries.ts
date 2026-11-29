import 'server-only';

import { supabaseAdmin } from './client';

const MAX_LOGIN_ATTEMPTS = 5;

export type MessageRow = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  embedding?: number[];
  created_at: string;
};

export async function saveMessage(
  role: 'user' | 'assistant',
  content: string,
  embedding?: number[]
): Promise<MessageRow> {
  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from('messages')
    .insert({ role, content, embedding })
    .select('id, role, content, embedding, created_at')
    .single();

  if (error || !data) {
    throw new Error(`Gagal menyimpan pesan: ${error?.message ?? 'tidak diketahui'}`);
  }

  return {
    id: data.id,
    role: data.role as 'user' | 'assistant',
    content: data.content,
    embedding: data.embedding as number[] | undefined,
    created_at: data.created_at,
  };
}

export async function getHistory({
  limit = 50,
  before,
}: { limit?: number; before?: string }): Promise<MessageRow[]> {
  const sb = supabaseAdmin();
  let q = sb
    .from('messages')
    .select('id, role, content, embedding, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (before) {
    q = q.lt('created_at', before);
  }

  const { data, error } = await q;

  if (error) {
    throw new Error(`Gagal memuat riwayat: ${error.message}`);
  }

  return (data ?? [])
    .map((row) => ({
      id: row.id,
      role: row.role as 'user' | 'assistant',
      content: row.content,
      embedding: row.embedding as number[] | undefined,
      created_at: row.created_at,
    }))
    .reverse();
}

export type FactRow = {
  id: string;
  key: string;
  value: string;
  updated_at: string;
};

export async function getFacts(limit = 40): Promise<FactRow[]> {
  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from('facts')
    .select('id, key, value, updated_at')
    .order('updated_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Gagal memuat fakta: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    key: row.key,
    value: row.value,
    updated_at: row.updated_at,
  }));
}

export async function upsertFact(key: string, value: string): Promise<void> {
  const sb = supabaseAdmin();
  const { error } = await sb
    .from('facts')
    .upsert({ key, value }, { onConflict: 'key' });

  if (error) {
    throw new Error(`Gagal menyimpan fakta: ${error.message}`);
  }
}

export async function deleteFact(id: string): Promise<void> {
  const sb = supabaseAdmin();
  const { error } = await sb.from('facts').delete().eq('id', id);

  if (error) {
    throw new Error(`Gagal menghapus fakta: ${error.message}`);
  }
}

export type SummaryRow = {
  id: string;
  content: string;
  covers_until: string;
  created_at: string;
};

export async function getSummaries(limit = 3): Promise<SummaryRow[]> {
  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from('summaries')
    .select('id, content, covers_until, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Gagal memuat ringkasan: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    content: row.content,
    covers_until: row.covers_until,
    created_at: row.created_at,
  }));
}

export async function saveSummary(
  content: string,
  coversUntil: string
): Promise<void> {
  const sb = supabaseAdmin();
  const { error } = await sb.from('summaries').insert({ content, covers_until: coversUntil });

  if (error) {
    throw new Error(`Gagal menyimpan ringkasan: ${error.message}`);
  }
}

export async function getUnsummarizedCount(): Promise<number> {
  const sb = supabaseAdmin();
  const { count, error } = await sb
    .from('messages')
    .select('*', { head: true, count: 'exact' })
    .is('summarized_at', null);

  if (error) {
    throw new Error(`Gagal menghitung pesan belum diringkas: ${error.message}`);
  }

  return count ?? 0;
}

export async function getLastFactJobCreatedAt(): Promise<string | null> {
  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from('memory_jobs')
    .select('created_at')
    .eq('kind', 'facts')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`Gagal memuat job fakta terakhir: ${error.message}`);
  }

  return data?.created_at ?? null;
}

export async function getMessageCountSince(iso: string): Promise<number> {
  const sb = supabaseAdmin();
  const { count, error } = await sb
    .from('messages')
    .select('*', { head: true, count: 'exact' })
    .gt('created_at', iso);

  if (error) {
    throw new Error(`Gagal menghitung pesan sejak: ${error.message}`);
  }

  return count ?? 0;
}

export async function getAllMessages(): Promise<MessageRow[]> {
  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from('messages')
    .select('id, role, content, summarized_at, created_at')
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(`Gagal memuat pesan untuk ekspor: ${error.message}`);
  }

  return (data ?? []).map((row: Record<string, unknown>) => ({
    id: String(row.id),
    role: row.role as 'user' | 'assistant',
    content: String(row.content),
    created_at: String(row.created_at),
  }));
}

export async function getAllFacts(): Promise<FactRow[]> {
  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from('facts')
    .select('id, key, value, updated_at')
    .order('updated_at', { ascending: true });

  if (error) {
    throw new Error(`Gagal memuat fakta untuk ekspor: ${error.message}`);
  }

  return (data ?? []).map((row: Record<string, unknown>) => ({
    id: String(row.id),
    key: String(row.key),
    value: String(row.value),
    updated_at: String(row.updated_at),
  }));
}

export async function getAllSummaries(): Promise<SummaryRow[]> {
  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from('summaries')
    .select('id, content, covers_until, created_at')
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(`Gagal memuat ringkasan untuk ekspor: ${error.message}`);
  }

  return (data ?? []).map((row: Record<string, unknown>) => ({
    id: String(row.id),
    content: String(row.content),
    covers_until: String(row.covers_until),
    created_at: String(row.created_at),
  }));
}

/** Kuota berbasis jendela tetap di DB, bukan memori proses (AGENTS.md §8).
 *
 * Menggunakan fungsi PostgreSQL `increment_rate_limit` yang melakukan
 * INSERT ... ON CONFLICT DO UPDATE SET count = count + 1 secara atomik,
 * sehingga tidak ada race condition read-modify-write antara concurrent
 * requests.
 *
 * Gagal tertutup (fail-closed): jika DB error atau fungsi RPC gagal,
 * rate limit tetap ditegakkan (return false) agar tidak terjadi bypass
 * kuota saat gangguan database.
 */
export async function consumeQuota(
  key: string,
  max: number,
  windowMs: number
): Promise<boolean> {
  const sb = supabaseAdmin();
  const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs).toISOString();

  const { data, error } = await sb
    .rpc('increment_rate_limit', {
      p_key: key,
      p_window_start: windowStart,
      p_max: max,
    })
    .maybeSingle();

  if (error) {
    // Gagal tertutup: anggap kuota telah tercapai sehingga request ditolak.
    return false;
  }

  return data === true;
}

export async function countLoginAttempts(ip: string, windowMs: number): Promise<number> {
  const sb = supabaseAdmin();
  const since = new Date(Date.now() - windowMs).toISOString();
  const { count, error } = await sb
    .from('login_attempts')
    .select('*', { head: true, count: 'exact' })
    .eq('ip', ip)
    .gt('attempted_at', since);

  if (error) {
    // Gagal tertutup: anggap kuota login telah tercapai sehingga request ditolak.
    return MAX_LOGIN_ATTEMPTS;
  }

  return count ?? 0;
}

export async function recordLoginAttempt(ip: string): Promise<void> {
  const sb = supabaseAdmin();
  await sb.from('login_attempts').insert({ ip });
}

export async function pruneOldRecords(retentionDays = 30): Promise<void> {
  const sb = supabaseAdmin();
  const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000).toISOString();
  await sb.from('login_attempts').delete().lt('attempted_at', cutoff);
  await sb.from('rate_limits').delete().lt('window_start', cutoff);
}
