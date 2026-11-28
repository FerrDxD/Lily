import 'server-only';

import { supabaseAdmin } from './client';

export type MessageRow = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
};

export async function saveMessage(
  role: 'user' | 'assistant',
  content: string
): Promise<MessageRow> {
  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from('messages')
    .insert({ role, content })
    .select('id, role, content, created_at')
    .single();

  if (error || !data) {
    throw new Error(`Gagal menyimpan pesan: ${error?.message ?? 'tidak diketahui'}`);
  }

  return {
    id: data.id,
    role: data.role as 'user' | 'assistant',
    content: data.content,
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
    .select('id, role, content, created_at')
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
      created_at: row.created_at,
    }))
    .reverse();
}
