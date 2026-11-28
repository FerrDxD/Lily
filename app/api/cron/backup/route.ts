import { NextResponse } from 'next/server';
import { buildSnapshot } from '@/lib/backup/snapshot';
import { pushSnapshot } from '@/lib/backup/github';
import { pruneOldRecords } from '@/lib/db/queries';

/** Dipanggil Vercel Cron sekali sehari. Wajib membawa x-cron-secret. */
export async function GET(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('x-cron-secret') !== secret) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  try {
    const snapshot = await buildSnapshot();
    const info = await pushSnapshot(snapshot);
    await pruneOldRecords(30);

    return NextResponse.json({ ok: true, ...info, messages: snapshot.messages.length });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'backup gagal' },
      { status: 500 }
    );
  }
}