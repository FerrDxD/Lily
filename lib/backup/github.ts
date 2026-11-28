import 'server-only';

/** Backup JSON harian ke repo GitHub privat lewat Contents API.
 *  Retensi 30 file terakhir; RPO 24 jam, RTO < 1 jam (GOVERNANCE §6). */

const BACKUP_DIR = 'backups';
const RETENTION = 30;

function config() {
  const token = process.env.BACKUP_GITHUB_TOKEN;
  const repo = process.env.BACKUP_REPO;
  if (!token || !repo) {
    throw new Error('BACKUP_GITHUB_TOKEN atau BACKUP_REPO belum diisi');
  }
  return { token, repo };
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export type BackupInfo = { path: string; date: string };

export async function pushSnapshot(snapshot: unknown): Promise<BackupInfo> {
  const { token, repo } = config();
  const path = `${BACKUP_DIR}/${todayIso()}.json`;
  const content = Buffer.from(JSON.stringify(snapshot, null, 2), 'utf-8').toString('base64');

  // Ambil sha file lama kalau ada, supaya bisa ditimpa pada hari yang sama.
  const existing = await fetch(
    `https://api.github.com/repos/${repo}/contents/${path}`,
    { headers: githubHeaders(token) }
  );

  const sha = existing.ok ? await existing.json().then((j) => j.sha as string) : undefined;

  const res = await fetch(`https://api.github.com/repos/${repo}/contents/${path}`, {
    method: 'PUT',
    headers: githubHeaders(token),
    body: JSON.stringify({
      message: `backup ${todayIso()}`,
      content,
      ...(sha ? { sha } : {}),
    }),
  });

  if (!res.ok) {
    throw new Error(`backup gagal: ${res.status} ${await res.text()}`);
  }

  await pruneOldBackups(token, repo);

  return { path, date: todayIso() };
}

export async function getLastBackup(): Promise<BackupInfo | null> {
  const { token, repo } = config();

  const res = await fetch(
    `https://api.github.com/repos/${repo}/contents/${BACKUP_DIR}`,
    { headers: githubHeaders(token) }
  );

  if (!res.ok) return null;

  const items = (await res.json()) as { name: string; type: string }[];
  const files = items
    .filter((i) => i.type === 'file' && i.name.endsWith('.json'))
    .map((i) => i.name.replace('.json', ''))
    .sort()
    .reverse();

  const latest = files[0];
  if (!latest) return null;

  return { path: `${BACKUP_DIR}/${latest}.json`, date: latest };
}

async function pruneOldBackups(token: string, repo: string): Promise<void> {
  const res = await fetch(
    `https://api.github.com/repos/${repo}/contents/${BACKUP_DIR}`,
    { headers: githubHeaders(token) }
  );
  if (!res.ok) return;

  const items = (await res.json()) as { name: string; type: string; sha: string }[];
  const files = items
    .filter((i) => i.type === 'file' && i.name.endsWith('.json'))
    .map((i) => ({ name: i.name, sha: i.sha }))
    .sort((a, b) => a.name.localeCompare(b.name))
    .reverse();

  for (const old of files.slice(RETENTION)) {
    await fetch(
      `https://api.github.com/repos/${repo}/contents/${BACKUP_DIR}/${old.name}`,
      {
        method: 'DELETE',
        headers: githubHeaders(token),
        body: JSON.stringify({ message: `hapus backup lama ${old.name}`, sha: old.sha }),
      }
    );
  }
}

function githubHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}