import { NextResponse } from 'next/server';
import { getFacts, getSummaries } from '@/lib/db/queries';
import { getJobs } from '@/lib/memory/jobs';
import { getLastBackup } from '@/lib/backup/github';

export async function GET(): Promise<Response> {
  const [facts, summaries, jobs, lastBackup] = await Promise.all([
    getFacts(40),
    getSummaries(3),
    getJobs(),
    getLastBackup().catch(() => null),
  ]);

  return NextResponse.json({ facts, summaries, jobs, lastBackup });
}
