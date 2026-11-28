# Companion

Website chat pribadi untuk satu pengguna. Karakter AI dengan persona tetap dan memori jangka panjang.

Dokumen acuan: [PRD](./docs/PRD.md) · [ARCHITECT](./docs/ARCHITECT.md) · [DESIGN](./docs/DESIGN.md) · [MILESTONES](./docs/MILESTONES.md) · [GOVERNANCE](./docs/GOVERNANCE.md)

## Setup lokal

```bash
bun install
cp .env.example .env.local
```

Isi `.env.local`:

1. `APP_PASSPHRASE_HASH` — jalankan `bun run hash "passphrase-kamu"`, salin hasilnya.
2. `COOKIE_SECRET` — string acak ≥ 32 karakter.
3. Sisanya menyusul di M1 (Supabase, NIM).

Jalankan:

```bash
bun dev
```

## Database

Buat project Supabase, lalu jalankan `supabase/migrations/0001_init.sql` di SQL Editor. Migrasi mengaktifkan pgvector, membuat tabel, dan mengaktifkan RLS tanpa policy (hanya service key server yang bisa mengakses).

## Deploy

Vercel + env yang sama seperti `.env.local`. Setelah deploy, buka domain dari HP dan masuk dengan passphrase.

## Catatan

- API key hanya di server. Jangan pernah memakai prefix `NEXT_PUBLIC_` untuk secret.
- Ketentuan data NVIDIA NIM: **belum diverifikasi**. Wajib dicek dan dicatat di sini sebelum dipakai rutin (lihat GOVERNANCE §5).
