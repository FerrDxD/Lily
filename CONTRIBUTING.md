# Kontribusi

Companion adalah website chat pribadi untuk **satu pengguna** — pemilik proyek. Ini bukan produk publik dan tidak direncanakan untuk multi-user. Karena itu, kontribusi eksternal tidak diharapkan, tetapi jika Anda ingin menyalin atau mengadaptasi ide-ide di sini untuk proyek pribadi Anda sendiri, silakan.

Jika Anda menemukan bug atau memiliki saran, buka issue di repositori ini. Saya akan mencoba menanggapi jika ada waktu.

## Aturan umum

- Jangan mengirimkan secret, API key, atau data pribadi ke dalam repo ini.
- Perubahan pada `PRD.md`, `ARCHITECT.md`, `DESIGN.md`, `GOVERNANCE.md`, dan `MILESTONES.md` perlu diskusi terlebih dahulu karena mencakup keputusan produk.
- Semua kode harus lulus `bun run typecheck`, `bun run lint`, dan `bun run build` sebelum di-commit.
- Jangan commit `.env`, file backup JSON, atau data pribadi apa pun.

## Milestone

Pekerjaan dibagi dalam milestone (lihat `docs/MILESTONES.md`):

- M0 — Fondasi
- M1 — Chat v0
- M2 — Memori
- M3 — HP / PWA
- M4 — Pengaman
- M5 — Persona final

Jika ingin mengerjakan sesuatu, ceritakan dulu di issue agar tidak terjadi duplikasi pekerjaan.

## Lisensi

Proyek ini adalah proyek pribadi. Tidak ada lisensi terbuka yang diberikan secara implisit.
