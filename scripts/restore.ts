/** Pulihkan data dari file backup JSON hasil /api/export atau cron backup.
 *  Pemakaian: bun run scripts/restore.ts backups/2026-11-28.json
 *
 *  Berhati-hati: perintah ini menimpa isi tabel. Jalankan pada project
 *  Supabase percobaan lebih dulu bila ragu.
 */
import { createClient } from '@supabase/supabase-js';
import { readFile } from 'node:fs/promises';

type Snapshot = {
  exported_at?: string;
  messages: { role: string; content: string; embedding?: number[] | null; created_at?: string; summarized_at?: string | null }[];
  facts: { key: string; value: string }[];
  summaries: { content: string; covers_until: string }[];
  persona: { active: string; versions: { content: string; note?: string | null }[] };
};

const file = process.argv[2];
if (!file) {
  console.error('pemakaian: bun run scripts/restore.ts <file-backup.json>');
  process.exit(1);
}

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_KEY;
if (!url || !key) {
  console.error('SUPABASE_URL dan SUPABASE_SERVICE_KEY wajib ada di env');
  process.exit(1);
}

const snapshot = JSON.parse(await readFile(file, 'utf-8')) as Snapshot;
const sb = createClient(url, key, { auth: { persistSession: false } });

if (snapshot.messages?.length) {
  const { error } = await sb.from('messages').insert(
    snapshot.messages.map((m) => ({
      role: m.role,
      content: m.content,
      ...(m.embedding ? { embedding: m.embedding } : {}),
      ...(m.created_at ? { created_at: m.created_at } : {}),
      ...(m.summarized_at ? { summarized_at: m.summarized_at } : {}),
    }))
  );
  if (error) throw new Error(`gagal memulihkan pesan: ${error.message}`);
  console.log(`pesan: ${snapshot.messages.length} baris`);
}

if (snapshot.facts?.length) {
  const { error } = await sb.from('facts').upsert(snapshot.facts, { onConflict: 'key' });
  if (error) throw new Error(`gagal memulihkan fakta: ${error.message}`);
  console.log(`fakta: ${snapshot.facts.length} baris`);
}

if (snapshot.summaries?.length) {
  const { error } = await sb.from('summaries').insert(snapshot.summaries);
  if (error) throw new Error(`gagal memulihkan ringkasan: ${error.message}`);
  console.log(`ringkasan: ${snapshot.summaries.length} baris`);
}

const versions = snapshot.persona?.versions ?? [];
if (versions.length) {
  const { error } = await sb
    .from('persona_versions')
    .insert(versions.map((v) => ({ content: v.content, note: v.note ?? null })));
  if (error) throw new Error(`gagal memulihkan persona: ${error.message}`);
  console.log(`persona: ${versions.length} versi`);
}

console.log('pemulihan selesai.');