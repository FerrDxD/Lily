import 'server-only';

import {
  getAllFacts,
  getAllMessages,
  getAllSummaries,
} from '../db/queries';
import { getJobs } from '../memory/jobs';
import { loadActivePersona, loadPersonaVersions } from '../persona/active';

export type Snapshot = {
  exported_at: string;
  schema: 'companion-backup/1';
  messages: Awaited<ReturnType<typeof getAllMessages>>;
  facts: Awaited<ReturnType<typeof getAllFacts>>;
  summaries: Awaited<ReturnType<typeof getAllSummaries>>;
  memory_jobs: Awaited<ReturnType<typeof getJobs>>;
  persona: { active: string; versions: Awaited<ReturnType<typeof loadPersonaVersions>> };
};

export async function buildSnapshot(): Promise<Snapshot> {
  const [messages, facts, summaries, memory_jobs, active, versions] = await Promise.all([
    getAllMessages(),
    getAllFacts(),
    getAllSummaries(),
    getJobs(),
    loadActivePersona(),
    loadPersonaVersions(),
  ]);

  return {
    exported_at: new Date().toISOString(),
    schema: 'companion-backup/1',
    messages,
    facts,
    summaries,
    memory_jobs,
    persona: { active, versions },
  };
}