# MILESTONES — Companion

| | |
|---|---|
| Versi | 1.0 |
| Tanggal | 2026-11-28 |
| Status | Disetujui |
| Dokumen terkait | [PRD.md](./PRD.md) · [ARCHITECT.md](./ARCHITECT.md) · [AGENTS.md](./AGENTS.md) |

Ukuran usaha: **S** = satu sesi kerja, **M** = beberapa sesi, **L** = perlu dipecah lagi saat dikerjakan.

## Ringkasan

| # | Milestone | Usaha | Bergantung pada | Status |
|---|---|---|---|---|
| M0 | Fondasi | S | — | selesai (deploy Vercel pending) |
| M1 | Chat v0 | M | M0 | selesai (uji HP pending) |
| M2 | Memori | L | M1 | selesai (runner tes belum) |
| M3 | HP / PWA | S | M1 | selesai (verifikasi perangkat asli pending) |
| M4 | Pengaman | S | M2 | selesai (uji restore & cron nyata pending) |
| M5 | Persona final | M | M1 | sebagian (wawancara + editor siap; iterasi pemilik berjalan) |

Catatan urutan:

- **M3 boleh jalan paralel dengan M2** — PWA tidak menunggu memori.
- **M5 (wawancara persona) boleh dimulai kapan saja**, bahkan sebelum M0, karena hasilnya berupa dokumen, bukan kode.
- **M1 adalah jalur cepat**: setelah M0 + M1, dia sudah bisa diajak ngobrol dari HP, walau belum punya memori.

---

## M0 — Fondasi

Tujuan: repo dan lingkungan siap, bisa di-deploy, akses terkunci.

- [x] Repo dibuat, `.gitignore` mencakup `.env`, `node_modules`, `.next`
- [x] Next.js + TypeScript strict + Tailwind terpasang
- [x] Supabase project dibuat; migrasi awal dijalankan (semua tabel di ARCHITECT §5)
- [x] pgvector aktif; index embedding dibuat
- [x] Halaman `/login` + route `/api/login` + `proxy.ts` cookie
- [x] Env lengkap di Vercel dan `.env.example`
- [ ] Deploy pertama berhasil; `/login` bisa diakses dari HP (butuh Vercel + env nyata)
- [x] `AGENTS.md` diperbarui dengan perintah yang benar-benar ada

**Selesai bila:** membuka domain dari HP memunculkan login, dan setelah passphrase benar masuk ke halaman kosong yang terlindungi.

---

## M1 — Chat v0

Tujuan: dia bisa diajak ngobrol, dari HP, dengan persona tetap.

- [x] Interface `ChatModel` + implementasi NIM (`lib/model/nim.ts`)
- [x] Retry + backoff untuk 429/timeout, error dipetakan ke kode internal
- [x] `persona/character.md` versi awal (sementara, hasil wawancara menyusul)
- [x] Route `/api/chat` streaming; pesan user disimpan sebelum model dipanggil
- [x] Balasan disimpan saat selesai; stream terputus tetap menyimpan sebagian
- [x] UI chat sesuai DESIGN (bubble, composer, indikator menulis, error bar)
- [x] `/api/history` memuat pesan terakhir saat halaman dibuka
- [ ] Uji di HP: kirim, terima, scroll, keyboard tidak menutupi composer (butuh deploy Vercel + Supabase nyata)

**Selesai bila:** dari HP, obrolan 20 pesan berturut-turut berjalan tanpa error mentah, dan setelah refresh pesan masih ada.

---

## M2 — Memori

Tujuan: dia ingat fakta dan cerita lama.

- [x] Embedding pesan saat disimpan (`passage`)
- [x] Retrieval saat membalas (`query`, top 8, skor minimum, dedup vs 20 terakhir)
- [x] RPC `match_messages` + index HNSW
- [x] Perakit konteks: persona + fakta + ringkasan + retrieval + 20 pesan terakhir
- [x] Batas token dan urutan pembuangan yang jelas
- [x] Ringkasan otomatis tiap ~30 pesan
- [x] Ekstraksi fakta tiap ~20 pesan (JSON tervalidasi)
- [x] `memory_jobs`: enqueue, proses, retry, status
- [x] `/memory`: fakta (bisa hapus), ringkasan, status job
- [ ] Test: konteks, retrieval, fakta, route gagal-model (belum ada runner tes)

**Selesai bila:** menyebut fakta baru → muncul di `/memory`; menyebut topik dari ≥ 30 pesan lalu → balasan memuat detail yang benar; mematikan model saat job berjalan → job tercatat gagal dan di-retry.

---

## M3 — HP / PWA

Tujuan: terasa seperti aplikasi, bukan tab browser.

- [ ] `manifest.json` + ikon 192/512/maskable
- [ ] `display: standalone`, `theme-color` sesuai `--bg`
- [ ] Safe-area atas/bawah; `100dvh`
- [ ] Uji iOS Safari dan Android Chrome
- [ ] "Add to Home Screen" menghasilkan ikon dan nama yang benar
- [ ] Tanpa address bar saat dibuka dari home screen

**Selesai bila:** dipasang dari HP, dibuka dari ikon, dan composer tetap terlihat saat keyboard muncul.

---

## M4 — Pengaman

Tujuan: data tidak hilang, kuota tidak terbakar.

- [ ] `/api/export` (pesan, fakta, ringkasan, persona, versi)
- [ ] Tombol export di menu
- [ ] `/api/cron/backup` + `CRON_SECRET`; tulis ke repo privat
- [ ] Retensi 30 backup; pembersihan otomatis
- [ ] `scripts/restore.ts` + uji restore di project Supabase percobaan
- [ ] Rate limit 60 pesan/jam (tabel `rate_limits`)
- [ ] Throttle login 5/15 menit (tabel `login_attempts`)
- [ ] Status backup terakhir di `/memory`
- [ ] Test: export lengkap, restore, throttle

**Selesai bila:** menghapus satu baris fakta secara manual di DB → bisa dipulihkan dari backup harian; mencoba login salah 6× → ditolak sementara; export bisa dibuka dan berisi persona.

---

## M5 — Persona final

Tujuan: dia terasa seperti dia, bukan chatbot.

- [ ] Wawancara: nama, umur, latar, cara memanggil pemilik, kebiasaan, topik favorit, hal yang tidak dia lakukan
- [ ] Tulis `persona/character.md` v1 lengkap dengan 5–10 contoh dialog
- [ ] Editor persona di `/persona` + riwayat versi
- [ ] Uji gaya: 3 sesi berbeda, bandingkan konsistensi
- [ ] Iterasi minimal 3 putaran berdasarkan catatan pemilik
- [ ] Persona final dijadikan versi aktif; seed repo diperbarui

**Selesai bila:** pemilik membaca 20 balasan acak dan tidak menemukan satu pun yang terasa "asisten AI"; versi persona bisa dikembalikan ke versi sebelumnya.

---

## Setelah v1

- Pencarian memori (bukan hanya retrieval otomatis)
- Ekspor per percakapan
- Tema terang
- Ringkasan mingguan otomatis ("apa yang terjadi minggu ini")
- Pesan pembuka berdasarkan waktu (pagi/malam) — tanpa notifikasi push

## Log

| Tanggal | Kejadian |
|---|---|
| 2026-11-28 | Dokumen milestone dibuat; semua belum dimulai |
