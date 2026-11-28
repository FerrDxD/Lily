import { NextResponse } from 'next/server';
import { getFacts, getSummaries } from '@/lib/db/queries';
import { getJobs } from '@/lib/memory/jobs';

export async function GET(): Promise<Response> {
  const [facts, summaries, jobs] = await Promise.all([
    getFacts(40),
    getSummaries(3),
    getJobs(),
  ]);

  return NextResponse.json({ facts, summaries, jobs });
}
