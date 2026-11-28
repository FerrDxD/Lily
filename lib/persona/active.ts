import 'server-only';

import { supabaseAdmin } from '../db/client';
import { loadPersonaSeed } from './seed';

export async function loadActivePersona(): Promise<string> {
  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from('persona_versions')
    .select('content')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`Gagal memuat persona: ${error.message}`);
  }

  if (data?.content) {
    return data.content;
  }

  return loadPersonaSeed();
}
