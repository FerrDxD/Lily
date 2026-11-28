import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getHistory } from '@/lib/db/queries';

const querySchema = z.object({
  before: z.string().datetime().optional(),
  limit: z.coerce.number().min(1).max(100).default(50),
});

export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const parse = querySchema.safeParse(Object.fromEntries(searchParams.entries()));

  if (!parse.success) {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  }

  const history = await getHistory({
    limit: parse.data.limit,
    before: parse.data.before,
  });

  return NextResponse.json({ messages: history });
}
