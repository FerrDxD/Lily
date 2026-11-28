import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  loadActivePersona,
  loadPersonaVersions,
  savePersonaVersion,
} from '@/lib/persona/active';

const saveSchema = z.object({
  content: z.string().min(1).max(20000),
  note: z.string().max(200).optional(),
});

export async function GET(): Promise<Response> {
  try {
    const [active, versions] = await Promise.all([
      loadActivePersona(),
      loadPersonaVersions(),
    ]);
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
    await savePersonaVersion(parsed.data.content, parsed.data.note ?? null);
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'gagal menyimpan persona' },
      { status: 500 }
    );
  }
}