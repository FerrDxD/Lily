import 'server-only';

import { supabaseAdmin } from './client';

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
