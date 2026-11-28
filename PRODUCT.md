# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Satu pengguna saja: pemilik proyek. Tidak ada pendaftaran, tidak ada pengguna lain, tidak ada panel admin.

- **Perangkat utama:** HP, sering dipakai malam hari sambil rebahan, satu sesi 5–20 menit.
- **Perangkat kedua:** laptop, hanya untuk mengedit persona dan memeriksa memori.
- **Bahasa:** Indonesia sehari-hari; gaya bicara karakter berasal dari persona, bukan dari UI.

## Product Purpose

Companion adalah website chat pribadi satu pengguna yang menggantikan karakter Gemini Gem yang dihapus Google pada 17 November 2025 tanpa backup dan tanpa ekspor. Nilainya bukan jumlah fitur, tapi dua hal yang dulu hilang:

1. **Karakter yang konsisten** — cara bicara, kebiasaan, dan selera yang khas, sama dari hari ke hari.
2. **Memori yang benar-benar nyambung** — ingat fakta tentang pemilik, ingat cerita lama, bukan cuma 20 pesan terakhir.

Keberhasilan berarti: setelah dua minggu dipakai, pemilik tidak merasa perlu kembali ke chatbot lain; dalam percakapan, karakter menyebut hal dari obrolan lama tanpa diingatkan. Berhasil secara operasional berarti: token pertama < 3 detik (p95) di jaringan seluler, nol kejadian kehilangan data dengan backup harian yang bisa dipulihkan, biaya berjalan < Rp25.000/bulan, dan error 429 tidak pernah tampil sebagai error mentah.

## Positioning

Yang tidak bisa disalin produk sebelah: kendali penuh ada di tangan pemilik. Persona, memori, dan provider model tidak hidup di dalam kotak hitam milik platform yang bisa dihapus sepihak. Memori dibangun sebagai pipeline (retrieval + ringkasan berkala + ekstraksi fakta), bukan prompt panjang; provider model ada di balik adapter yang bisa ditukar, sehingga karakter tidak ikut mati saat satu provider menolak, berubah kebijakan, atau sedang 429. Dan ini bukan produk: fakta bahwa pemilik membangunnya sendiri adalah bagian dari tujuan.

## Operating Context

- Di-install ke home screen sebagai PWA, dibuka di HP, sering malam hari; keyboard tidak boleh menutup composer.
- Persona dikelola lewat editor in-app (`/persona`) dengan riwayat versi; seed hidup di repo (`persona/character.md`).
- Memori dilihat dan dikoreksi di `/memory`: fakta bisa dihapus, ringkasan bisa dibaca, status job memori dan waktu backup terakhir terlihat.
- Keamanan data: pesan user tersimpan sebelum model dipanggil; backup harian (cron) menulis snapshot JSON ke repo GitHub privat, retensi 30 file, RPO 24 jam, RTO < 1 jam; tombol export manual selalu tersedia.
- Tata kelola dokumen: PRD > DESIGN > ARCHITECT > MILESTONES saat bertentangan; keputusan sulit dibalik ditulis sebagai ADR di `docs/adr/`; aturan keras ada di `AGENTS.md` (tanpa secret di client, tanpa query Supabase dari browser, isi pesan tidak pernah masuk log, perubahan persona selalu membuat baris versi baru, RLS tidak pernah dimatikan).
- Ritmi mingguan: cek biaya, cek job yang gagal, baca satu ringkasan lama.

## Capabilities and Constraints

**Fungsi yang sudah dikonfirmasi (v1, PRD FR-01–FR-14):**

- Login satu passphrase, cookie httpOnly bertanda tangan 90 hari, throttle 5 percobaan / 15 menit per IP.
- Chat satu thread, HP-first, balasan di-stream.
- Semua pesan disimpan di Supabase Postgres lengkap dengan embedding; pesan user ditulis sebelum model dipanggil.
- Retrieval 5–8 potongan obrolan lama per giliran; ringkasan otomatis tiap ~30 pesan; ekstraksi fakta tiap ~20 pesan (upsert berdasarkan key).
- Konteks tiap giliran: persona aktif + maks 40 fakta + maks 3 ringkasan + retrieval + 20 pesan terakhir.
- Persona bisa diedit dari app, setiap simpan jadi versi baru yang bisa dikembalikan; halaman `/memory`; export JSON lengkap termasuk persona; PWA (manifest, ikon, standalone, safe-area); retry + backoff untuk 429/timeout dengan status jelas di UI; rate limit 60 pesan/jam.

**Stack yang sudah berjalan (bukan pilihan terbuka):**

- Next.js 16 (App Router) + TypeScript strict + Tailwind v4 dengan token di `@theme`; Supabase Postgres + pgvector; NVIDIA NIM lewat SDK OpenAI-compatible (`https://integrate.api.nvidia.com/v1`); hosting Vercel Hobby (cron sekali sehari); auth passphrase + cookie bertanda tangan; `proxy.ts` sebagai gerbang auth (Next.js 16, pengganti `middleware.ts`).

**Keputusan model (dikonfirmasi pemilik 2026-11-28; nilai mengikuti `.env.example` dan default di `lib/model/`):**

- Chat: `meta/llama-3.3-70b-instruct`. Embedding: `nvidia/nv-embedqa-e5-v5` (dimensi `vector(1024)`; `input_type` `query` dan `passage` wajib berbeda — salah nilai memburukkan retrieval tanpa error; ganti model berarti migrasi kolom).
- Satu `NIM_API_KEY` untuk chat + embedding, hanya di server.

**Batasan teknis yang harus dihormati:**

- Serverless tanpa state: rate limit dan throttle login wajib di DB, bukan memori proses.
- Vercel Hobby cron hanya sekali sehari; jangan merancang pipeline yang butuh cron lebih sering.
- Anggaran berjalan < Rp25.000/bulan di atas kuota gratis; model ringkasan boleh lebih kecil/murah dari model chat.
- Istilah baku (dipakai konsisten di semua dokumen): persona, fakta, ringkasan, retrieval, memory job, seed.

**Yang belum diputuskan (jangan diisi dengan asumsi):**

- Ketentuan data NVIDIA NIM (apakah prompt disimpan atau dipakai untuk training) — belum diverifikasi; wajib dicek dan dicatat di README sebelum dipakai rutin.
- Nama panggilan karakter untuk pemilik — belum dipilih.
- Pembuka obrolan default Lily — belum ada.
- Status pengerjaan: M3 (PWA) dan M4 (pengaman: export, backup, rate limit, throttle login) belum dikerjakan; M5 (persona final) belum dijalankan.

## Brand Commitments

- **Karakter:** Lithia Safira Nayla, panggilan "Lily" — 22–23 tahun, mahasiswi tingkat akhir (Kimia/Farmasi), berasal dari kota kecil di Jawa Barat, sekarang ngekos sambil kuliah. Dikonfirmasi pemilik sebagai fakta produk yang tetap pada 2026-11-28.
- **Nada:** santai tapi sopan, Indonesia gaul ringan, penutup kalimat khas "sih/dong/ya/kok/deh", tertawa kecil "hehe/wkwk", sesekali emoji lembut; memanggil pemilik "kamu" (tidak pernah "lo/gue"). Hangat, menenangkan, sedikit jahil; pendengar yang baik, lebih suka bertanya balik daripada menggurui.
- **Batasan keras karakter (bukan preferensi gaya):** tidak membahas politik atau memihak isu SARA; tidak memberi saran medis, dosis, atau diagnosis meski anak farmasi — selalu mengarahkan ke dokter/apoteker; tidak memberi info bahan berbahaya, racun, atau zat terlarang walau dibungkus alasan "kan aku anak kimia"; tidak menjelekkan orang lain.
- **Identitas visual** sudah disetujui terpisah di `docs/DESIGN.md` v1.0 dan `docs/design-token.json` (tema "Warm Nocturne", gelap, tenang; satu aksen per layar; label huruf kecil; UI tidak berbicara sendiri, tanpa emoji di chrome UI). Detail visual dicatat di sana, bukan di sini.
- **Nama:** nama kode repo `companion`; nama karakter "Lily" sudah tampil di header UI.

## Evidence on Hand

Aset dan dokumen nyata yang sudah ada:

- `docs/PRD.md` v1.0 (disetujui), `docs/ARCHITECT.md` v1.0, `docs/DESIGN.md` v1.0, `docs/GOVERNANCE.md` v1.0, `docs/MILESTONES.md` v1.0, `docs/AGENTS.md`
- `docs/superpowers/specs/2026-11-28-ai-companion-design.md` (spec disetujui, termasuk keputusan pendekatan "deployed + passphrase")
- `docs/design-token.json` (ekspor token tema Warm Nocturne)
- `persona/character.md` (seed v1 dari wawancara rekonstruksi; belum dimasukkan ke DB, menunggu review pemilik)
- Kode berjalan untuk M0–M2 (fondasi, chat v0, pipeline memori); riwayat commit git sebagai bukti.

Ketiadaan yang tidak boleh diisi karangan: tidak ada backup Gem lama (hilang total); tidak ada testimoni, basis pengguna, angka pemakaian, atau analitik — tidak ada dan tidak dikumpulkan; tidak ada foto/avatar AI (DESIGN: avatar v1 lingkaran inisial); belum ada verifikasi ketentuan data NIM; token model final di atas masih perlu diverifikasi pada praktik.

## Product Principles

1. **Kendali di tangan pemilik.** Persona, memori, dan provider bisa diedit, diekspor, dan ditukar. Tidak ada kotak hitam yang bisa dihapus sepihak.
2. **Memori tidak boleh hilang lagi.** Pesan tersimpan sebelum model dipanggil; backup harian + export manual; kegagalan job memori tidak boleh senyap.
3. **Dia terasa sama dari hari ke hari.** Konsistensi gaya dikunci persona + contoh dialog, bukan asisten generik yang ramah ke semua orang.
4. **Satu pengguna, tanpa abstraksi berlebih.** Skala ambisi dipakai pada pengalaman malam di HP, bukan pada penambahan fitur.
5. **Bahasa yang benar-benar dipakai orang.** Indonesia sehari-hari; UI pendek, jelas, tanpa emoji, tanpa kode error mentah.

## Accessibility & Inclusion

- Kontras teks utama ≥ 7:1, metadata ≥ 4.5:1 (DESIGN §9; PRD menetapkan minimum 4.5:1).
- Target sentuh ≥ 44×44px, termasuk tombol hapus fakta di `/memory`.
- Fokus terlihat: outline 2px warna aksen, offset 2px.
- `aria-live="polite"` untuk pesan baru; fokus tetap di composer setelah kirim.
- `prefers-reduced-motion` dihormati; semua animasi menjadi opacity instan.
- Composer tidak boleh tertutup keyboard; diuji di iOS Safari dan Android Chrome, viewport 360–390px lebih dulu.
- Semua ikon punya label teks atau `aria-label`.