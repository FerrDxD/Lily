import { buildSnapshot } from '@/lib/backup/snapshot';

export async function GET(): Promise<Response> {
  try {
    const snapshot = await buildSnapshot();
    const body = JSON.stringify(snapshot, null, 2);
    const date = new Date().toISOString().slice(0, 10);

    return new Response(body, {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="companion-${date}.json"`,
      },
    });
  } catch (err: unknown) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'ekspor gagal' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}