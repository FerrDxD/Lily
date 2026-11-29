# Lily Chat

Website chat pribadi untuk satu pengguna. Karakter AI **Lily** (Lithia Safira Nayla) dengan persona tetap dan memori jangka panjang. Bukan produk, bukan multi-user, bukan untuk publik — cuma untuk satu orang di satu HP.

Dokumen acuan: [PRD](./docs/PRD.md) · [ARCHITECT](./docs/ARCHITECT.md) · [DESIGN](./docs/DESIGN.md) · [MILESTONES](./docs/MILESTONES.md) · [GOVERNANCE](./docs/GOVERNANCE.md)

## Fitur v1

- Login satu passphrase, cookie httpOnly bertanda tangan 90 hari
- Throttle login 5 percobaan / 15 menit per IP
- Chat satu thread, HP-first, balasan di-stream
- Pesan disimpan ke Supabase Postgres sebelum model dipanggil
- Rate limit 60 pesan / jam per sesi
- Retrieval 5–8 potongan obrolan lama per giliran (retrieval + dedup)
- Ringkasan otomatis tiap ~30 pesan
- Ekstraksi fakta tiap ~20 pesan (upsert berdasarkan key)
- Konteks: persona aktif + maks 40 fakta + maks 3 ringkasan + retrieval + 20 pesan terakhir
- Pipeline memori dengan `memory_jobs`: enqueue, proses, retry maks 3×, status terlihat di `/memory`
- Editor persona di `/persona` dengan riwayat versi
- Halaman `/memory`: fakta (bisa dihapus), ringkasan, status job, waktu backup terakhir
- `/api/export`: unduh JSON lengkap (pesan, fakta, ringkasan, persona, versi)
- Backup otomatis harian ke repo GitHub privat via Vercel Cron
- PWA: `manifest.webmanifest`, ikon, standalone, safe-area keyboard
- Aksesibilitas: kontras ≥ 7:1, target sentuh ≥ 44px, `prefers-reduced-motion`
- Error handling: 429/timeout retry + backoff, pesan jelas tanpa kode mentah

## Stack

- Next.js 16 (App Router) + TypeScript strict + Tailwind v4
- Supabase Postgres + pgvector (embedding 2048 dimensi)
- NVIDIA NIM (`https://integrate.api.nvidia.com/v1`, OpenAI-compatible) — satu key untuk chat + embedding
- Hosting: Vercel (Hobby)

## Setup lokal

```bash
bun install
cp .env.example .env.local
```

Isi `.env.local`:

1. `APP_PASSPHRASE_HASH` — jalankan `bun run hash "passphrase-kamu"`, salin hasilnya.
2. `COOKIE_SECRET` — string acak ≥ 32 karakter.
3. `NIM_API_KEY` — dari build.nvidia.com.
4. `NIM_CHAT_MODEL`, `NIM_EMBED_MODEL` — sesuai model yang dipakai.
5. `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` — dari project Supabase.
6. `CRON_SECRET`, `BACKUP_GITHUB_TOKEN`, `BACKUP_REPO` — untuk backup harian (opsional untuk coba-coba lokal).

Jalankan:

```bash
bun dev
```

## Database

Buat project Supabase, lalu jalankan migrasi di SQL Editor sesuai urutan:

1. `supabase/migrations/0001_init.sql` — semua tabel, pgvector, RLS
2. `supabase/migrations/0002_memory_rpc.sql` — fungsi `match_messages` (retrieval vektor)
3. `supabase/migrations/0004_embed_2048.sql` — kolom embedding `vector(2048)`
4. `supabase/migrations/0005_rate_limit_atomic.sql` — fungsi `increment_rate_limit`

## Perintah

```bash
bun install           # instal dependensi
bun dev               # localhost:3000
bun build             # build produksi
bun start             # jalankan produksi
bun lint              # eslint
bun typecheck         # tsc --noEmit
bun run hash "pass"   # buat APP_PASSPHRASE_HASH
bun run icons         # buat ikon PWA dari public/icon.svg
bun run restore backups/2026-11-28.json  # pulihkan dari backup
bun run seed:persona  # masukkan persona/character.md ke DB (hanya jika tabel kosong)
```

## Deploy

Vercel + env yang sama seperti `.env.local`. Setelah deploy, buka domain dari HP dan masuk dengan passphrase.

## Catatan

- API key hanya di server. Jangan pernah memakai prefix `NEXT_PUBLIC_` untuk secret.
- Ketentuan data NVIDIA NIM: **belum diverifikasi**. Wajib dicek dan dicatat di sini sebelum dipakai rutin (lihat GOVERNANCE §5).
- Semua tabel Supabase memiliki RLS aktif tanpa policy — hanya service key (server) yang bisa mengakses.
