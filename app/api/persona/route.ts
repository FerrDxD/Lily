import { NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/db/client';
import { loadPersonaSeed } from '@/lib/persona/seed';

const saveSchema = z.object({
  content: z.string().min(1).max(20000),
  note: z.string().max(200).optional(),
});

export async function GET(): Promise<Response> {
  try {
    const active = await loadActivePersona();
    const versions = await loadPersonaVersions();
    return NextResponse.json({ active, versions });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'gagal memuat persona' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  }

  const parsed = saveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  }

  try {
    const sb = supabaseAdmin();
    const { error } = await sb.from('persona_versions').insert({
      content: parsed.data.content,
      note: parsed.data.note ?? null,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'gagal menyimpan persona' },
      { status: 500 }
    );
  }
}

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

export async function loadPersonaVersions(): Promise<
  { id: string; content: string; note: string | null; created_at: string }[]
> {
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