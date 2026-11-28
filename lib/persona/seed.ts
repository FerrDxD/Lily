import 'server-only';

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

let cached: string | null = null;

export async function loadPersonaSeed(): Promise<string> {
  if (cached) return cached;

  const file = join(process.cwd(), 'persona', 'character.md');
  try {
    cached = await readFile(file, 'utf-8');
    return cached;
  } catch {
    cached =
      'Kamu adalah teman obrolan pribadi. Bicara santai, sopan, dan hangat dalam bahasa Indonesia.';
    return cached;
  }
}
