# AGENTS — Companion

Panduan untuk agen AI (atau manusia) yang bekerja di repo ini. Baca ini dulu sebelum menyentuh kode.

## 1. Proyek ini apa

Website chat pribadi untuk **satu pengguna**: karakter AI dengan persona tetap dan memori jangka panjang (retrieval + ringkasan + fakta). Bukan produk, bukan multi-user, bukan untuk publik.

Baca berurutan:

1. [PRD.md](./PRD.md) — apa dan kenapa
2. [DESIGN.md](./DESIGN.md) — tampilan dan rasa
3. [ARCHITECT.md](./ARCHITECT.md) — bagaimana dibangun
4. [MILESTONES.md](./MILESTONES.md) — urutan kerja
5. [GOVERNANCE.md](./GOVERNANCE.md) — aturan perubahan dan data

## 2. Perintah

Repo belum di-scaffold. Setelah M0 selesai, perintah standar:

```bash
bun install
bun dev          # localhost:3000
bun build
bun start
bun lint
bun typecheck    # tsc --noEmit
bun run hash "passphrase"  # buat APP_PASSPHRASE_HASH
```

Jangan menambah script baru tanpa memperbarui bagian ini.

## 3. Peta file penting

| Path | Isi |
|---|---|
| `app/api/chat/route.ts` | Alur utama: simpan → embed → retrieve → stream → simpan |
| `lib/memory/context.ts` | Perakit konteks; ubah dengan hati-hati |
| `lib/memory/retrieve.ts` | Pencarian vektor |
| `lib/model/chat.ts` | Interface provider; jangan bocorkan tipe SDK ke UI |
| `lib/model/nim.ts` | Implementasi NIM + retry/backoff |
| `persona/character.md` | Seed persona; versi aktif ada di DB |
| `supabase/migrations/` | Skema; satu migrasi per perubahan |
| `proxy.ts` | Gerbang auth (Next.js 16 mengganti `middleware.ts`); jangan longgarkan tanpa alasan tertulis |

## 4. Aturan keras

- **Jangan pernah** menaruh `NIM_API_KEY`, service key Supabase, atau secret apa pun di kode client atau variabel `NEXT_PUBLIC_*`.
- **Jangan pernah** query Supabase langsung dari browser. Semua lewat route handler/server component.
- **Jangan pernah** menulis isi pesan pengguna ke log, error message, atau analytics.
- **Jangan pernah** menghapus atau menimpa pesan/fakta tanpa jalur yang bisa dilihat pengguna.
- **Jangan pernah** mengubah persona tanpa membuat baris baru di `persona_versions`.
- **Jangan pernah** mematikan RLS.
- **Jangan** commit `.env`, file backup JSON, atau data pribadi apa pun.
- **Jangan** menambah dependency berat (ORM, state manager, UI kit besar) tanpa alasan yang ditulis di PR/commit.

## 5. Konvensi kode

- TypeScript `strict`; hindari `any`; validasi input dengan zod di batas route.
- Server-only module ditandai `import 'server-only'`.
- Nama file: `kebab-case`; komponen: `PascalCase`.
- Route handler tipis; logika di `lib/`.
- Error provider dipetakan ke kode internal (`RATE_LIMIT`, `MODEL`, `TIMEOUT`), bukan dilempar mentah ke UI.
- Komentar hanya untuk keputusan yang tidak jelas dari kode.

## 6. Alur kerja

1. Pilih item dari [MILESTONES.md](./MILESTONES.md); jangan lompat milestone tanpa alasan.
2. Implementasi kecil dan bisa diverifikasi.
3. Jalankan test yang relevan; pipeline memori wajib punya test.
4. Perbarui dokumen bila perilaku berubah (PRD/ARCHITECT/DESIGN).
5. Tandai item milestone selesai.

## 7. Test yang wajib ada

- **Perakit konteks:** urutan bagian, batas token, deduplikasi retrieval.
- **Ekstraksi fakta:** parsing JSON, upsert, penanganan output rusak.
- **Retrieval:** skor minimum, dedup terhadap pesan terakhir.
- **Route chat:** pesan tersimpan walau model gagal; 429 → kode `RATE_LIMIT`.
- **Auth:** cookie invalid ditolak; throttle login bekerja.
- **Export:** berisi pesan, fakta, ringkasan, persona.

## 8. Jebakan yang sudah diketahui

- **Streaming + persistensi:** simpan pesan user sebelum memanggil model; simpan balasan saat `done`, termasuk kasus stream terputus.
- **Dimensi embedding:** `vector(1024)` harus cocok dengan model; ganti model = migrasi kolom.
- **`input_type` NIM:** query dan passage memakai nilai berbeda; salah nilai = hasil retrieval buruk tanpa error.
- **Vercel Hobby cron:** hanya sekali sehari; jangan merancang pipeline yang butuh cron sering.
- **Serverless tanpa state:** rate limit dan throttle harus di DB, bukan di memori proses.
- **iOS PWA:** `100dvh` dan safe-area; keyboard menutupi composer kalau salah layout.

## 9. Definition of Done

Sebuah perubahan selesai bila:

- Perilaku sesuai kriteria penerimaan di PRD/MILESTONES.
- Test relevan lulus; `bun typecheck` dan `bun lint` bersih.
- Tidak ada secret atau data pribadi di diff.
- Dokumen diperbarui bila perilaku berubah.
- Diverifikasi di viewport HP (≤ 390px), bukan hanya desktop.

## 10. Saat ragu

- Soal **apa** yang dibangun → PRD menang.
- Soal **tampilan** → DESIGN menang.
- Soal **cara** membangun → ARCHITECT menang.
- Soal **keputusan sulit dibalik** → tulis ADR di `docs/adr/` sebelum implementasi.
