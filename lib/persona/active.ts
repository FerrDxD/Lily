import 'server-only';

import { supabaseAdmin } from '../db/client';
import { loadPersonaSeed } from './seed';

export type PersonaVersion = {
  id: string;
  content: string;
  note: string | null;
  created_at: string;
};

export async function loadActivePersona(): Promise<string> {
  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from('persona_versions')
    .select('content')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`gagal memuat persona: ${error.message}`);
  }

  return data?.content ?? loadPersonaSeed();
}

export async function loadPersonaVersions(): Promise<PersonaVersion[]> {
  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from('persona_versions')
    .select('id, content, note, created_at')
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    throw new Error(`gagal memuat riwayat persona: ${error.message}`);
  }

  return (data ?? []).map((row: Record<string, unknown>) => ({
    id: String(row.id),
    content: String(row.content),
    note: row.note == null ? null : String(row.note),
    created_at: String(row.created_at),
  }));
}

export async function savePersonaVersion(content: string, note: string | null): Promise<void> {
  const sb = supabaseAdmin();
  const { error } = await sb.from('persona_versions').insert({ content, note });

  if (error) {
    throw new Error(`gagal menyimpan persona: ${error.message}`);
  }
}