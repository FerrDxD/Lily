/** Memasukkan persona/character.md ke tabel persona_versions sebagai
 *  versi pertama. Aman diulang: hanya berjalan bila tabel masih kosong,
 *  supaya riwayat versi milik pemilik tidak pernah ditimpa.
 *
 *  Pemakaian: bun run seed:persona
 */
import { createClient } from '@supabase/supabase-js';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_KEY;
if (!url || !key) {
  console.error('SUPABASE_URL dan SUPABASE_SERVICE_KEY wajib ada di env');
  process.exit(1);
}

const sb = createClient(url, key, { auth: { persistSession: false } });

const { count } = await sb
  .from('persona_versions')
  .select('*', { head: true, count: 'exact' });

if (count && count > 0) {
  console.log(`riwayat persona sudah berisi ${count} versi — dilewati.`);
  process.exit(0);
}

const file = join(process.cwd(), 'persona', 'character.md');
const content = await readFile(file, 'utf-8');

const { error } = await sb
  .from('persona_versions')
  .insert({ content, note: 'seed v1 — hasil wawancara rekonstruksi' });

if (error) {
  console.error(`gagal menyimpan seed persona: ${error.message}`);
  process.exit(1);
}

console.log('seed persona tersimpan sebagai versi pertama.');