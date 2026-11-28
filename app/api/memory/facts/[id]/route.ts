import { NextResponse } from 'next/server';
import { deleteFact } from '@/lib/db/queries';

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const { id } = await params;
  try {
    await deleteFact(id);
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menghapus fakta' },
      { status: 500 }
    );
  }
}
