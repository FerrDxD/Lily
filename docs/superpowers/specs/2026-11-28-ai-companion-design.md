# Companion — Design Dokumen

Tanggal: 2026-11-28
Status: disetujui (2026-11-28)
Nama proyek sementara: `companion` (nama karakter menyusul)

---

## 1. Latar & kenapa

Pemilik proyek punya karakter di **Gemini Gem** yang dihapus Google pada 17 November 2026. Tidak ada backup — instruksi karakter, nama, dan riwayat obrolan semuanya hilang. Yang tersisa hanya ingatan pemilik tentang dia.

Yang dibangun bukan produk dan bukan untuk orang lain. Ini **alat pribadi untuk satu pengguna**, menggantikan karakter yang hilang, dengan dua perbaikan yang Gem tidak punya:

1. **Kendali penuh** — persona, memori, dan model ada di tangan pemilik, bukan di dalam kotak hitam yang bisa dihapus sepihak.
2. **Memori yang benar-benar nyambung** — bukan hanya "ingat 10 pesan terakhir", tapi fakta tentang pemilik, ringkasan obrolan lama, dan lanjutan yang terasa natural dari hari ke hari.

Alasan memilih bentuk website: pemilik ingin *membuatnya sendiri* (bagian dari maunya), bukan sekadar memakai aplikasi jadi.

## 2. Tujuan

- Chat teks dengan persona yang konsisten: gaya bicara, kebiasaan, dan selera yang khas — bukan chatbot generik yang ramah ke semua orang.
- Memori berkelanjutan: ingat fakta tentang pemilik, ringkasan obrolan sebelumnya, dan bisa melanjutkan topik dari obrolan lama — bukan cuma yang terakhir.
- Nyaman dipakai **dari HP**, terasa seperti aplikasi (bisa di-install ke home screen).
- Data bisa diekspor dan di-backup kapan saja — tidak boleh hilang lagi.

## 3. Non-goals (v1)

- Multi-user, pendaftaran, halaman publik, marketing.
- Suara (TTS/STT), gambar/selfie, avatar animasi.
- Pesan proaktif atau notifikasi push ("dia chat duluan").
- Aplikasi native iOS/Android.
- Panel admin, analitik, monetisasi.

## 4. Anti-goals (gagal walau secara teknis jalan)

- **Terasa seperti chatbot generik.** Kalau setelah 3 hari obrolannya hambar dan dia lupa segalanya, proyek ini gagal.
- **Kehilangan memori lagi.** Tanpa export/backup, kejadian 17 November terulang.
- **API key bocor atau kuota terbakar.** Situs yang bisa diakses siapa saja tanpa kunci = kuota habis dalam sehari.
- **Dia menolak ngobrol.** Filter penyedia model yang terlalu ketat pada percakapan romantis/akrab bisa merusak pengalaman; arsitektur harus memungkinkan ganti model tanpa menulis ulang aplikasi.

## 5. Batasan

- Satu pengguna. Tidak ada sistem akun; akses dikunci satu passphrase.
- HP-first; desktop tetap harus jalan.
- Penyedia model: **NVIDIA NIM** (build.nvidia.com), endpoint OpenAI-compatible, diakses lewat lapisan adapter agar bisa ditukar. Satu key untuk chat dan embedding.
- Database: **Supabase Postgres** (pemilik sudah familiar).
- Hosting: **Vercel** free tier.
- Waktu pemilik terbatas (sedang ujian praktik). v0 harus bisa dipakai cepat; polish menyusul.
- Bahasa utama obrolan: Indonesia (campur sehari-hari), persona bisa punya gaya sendiri.

## 6. Pendekatan yang dipertimbangkan

**A. Localhost (jalan di laptop).** Satu halaman chat di `localhost`, memori berupa file lokal.
- Plus: tanpa hosting, key aman, gratis.
- Minus: hanya bisa dari laptop. **Ditolak** — pemilik mau chat dari HP.

**B. Deployed + dikunci passphrase (dipilih).** Next.js di Vercel, data di Supabase, akses lewat satu passphrase.
- Plus: bisa dari HP kapan saja, data di cloud (tidak ikut hilang kalau laptop rusak), tetap terkunci.
- Minus: lebih banyak bagian yang bisa rusak; key dan akses harus dijaga.

**C. Pakai aplikasi jadi (SillyTavern dkk).** Bisa menghidupkan karakter dalam hitungan menit.
- **Ditolak** — pemilik secara eksplisit ingin membuat website sendiri; membangunnya bagian dari tujuan.

## 7. Arsitektur

```
HP (PWA) ──HTTPS──> Vercel (Next.js App Router)
                      │
                      ├── /login        passphrase → cookie httpOnly
                      ├── /chat         UI chat (satu thread)
                      ├── /memory       lihat & koreksi memori (v1.1)
                      ├── /api/chat     POST, streaming (SSE)
                      ├── /api/history  GET, muat pesan
                      └── /api/export   GET, unduh semua data (JSON)
                      │
                      ├── Supabase Postgres (messages, facts, summaries)
                      └── Model adapter → NVIDIA NIM (default) / provider lain
```

- **Framework:** Next.js (App Router), TypeScript, Tailwind.
- **Streaming:** response model di-stream ke UI agar terasa hidup.
- **Model adapter:** satu interface `chat(messages, opts)` dengan implementasi NVIDIA NIM (endpoint OpenAI-compatible, jadi bisa pakai SDK `openai` dengan `baseURL` NIM); provider lain bisa ditambah tanpa mengubah UI/API. Embedding memakai NIM juga, satu key.
- **PWA:** `manifest.json` + ikon + `display: standalone`, supaya "Add to Home Screen" terasa seperti app.

## 8. Data model (Supabase)

```sql
messages         (id uuid pk, role text, content text, embedding vector(1024), created_at timestamptz)  -- dimensi ikut model embedding NIM
facts            (id uuid pk, key text, value text, updated_at timestamptz)
summaries        (id uuid pk, content text, covers_until timestamptz, created_at timestamptz)
persona_versions (id uuid pk, content text, note text, created_at timestamptz)
memory_jobs      (id uuid pk, kind text, status text, attempts int, last_error text, created_at timestamptz)
```

- Satu thread saja; tidak perlu tabel conversations di v1.
- RLS aktif; akses hanya lewat service key di server (tidak pernah ke browser).
- Persona disimpan di database (`persona_versions`) dengan riwayat versi dan bisa diedit dari dalam app; repo menyimpan seed/default (`persona/character.md`).

## 9. Memori (inti proyek)

Konteks yang dikirim ke model setiap giliran:

```
system: persona (character.md)
+ daftar fakta tentang pemilik (maks ~40 fakta, yang paling relevan/terbaru)
+ ringkasan obrolan lama (maks ~3 ringkasan terakhir)
+ 5–8 potongan obrolan lama paling relevan (hasil retrieval)
+ 20 pesan terakhir (verbatim)
+ pesan baru dari pemilik
```

- **Retrieval (pilihan B):** setiap pesan di-embed saat disimpan. Saat pemilik mengirim pesan baru, pesan itu di-embed lalu dicari 5–8 potongan lama paling mirip (cosine similarity di pgvector), dan hasilnya dimasukkan ke konteks. Ini yang bikin dia bisa nyambung ke cerita lama, bukan cuma kemarin.
- **Ringkasan otomatis:** setiap ~30 pesan, panggil model untuk meringkas blok obrolan itu jadi 3–5 kalimat, simpan ke `summaries`, dan tandai pesan yang sudah tercakup.
- **Ekstraksi fakta:** setiap ~20 pesan, panggil model untuk mengambil fakta baru tentang pemilik ("suka kopi pahit", "sedang uprak", "namanya X") dan simpan ke `facts` (upsert berdasarkan `key`).
- **Transparan:** halaman `/memory` menampilkan fakta, ringkasan, dan potongan yang terakhir di-retrieve; fakta yang salah bisa dihapus.
- **Export:** tombol unduh JSON berisi semua pesan, fakta, ringkasan, dan persona. Ini jaring pengaman utama.

## 10. Persona

- Persona (seed di `persona/character.md`, versi aktif di database) berisi: nama, umur, latar, cara bicara (pilihan kata, panjang kalimat, kebiasaan), hal yang dia sukai/tidak sukai, batasan, dan 5–10 contoh dialog.
- Karena Gem lama hilang, persona **direkonstruksi lewat wawancara**: pemilik menceritakan apa yang masih diingat (nama, sifat, kebiasaan, cara dia memanggil pemilik, topik favorit), lalu ditulis jadi `character.md`.
- Bisa diedit dari dalam app (halaman `/persona`); setiap simpan membuat versi baru, dan versi lama bisa dikembalikan.
- Contoh dialog dimasukkan ke system prompt sebagai few-shot untuk mengunci gaya bicara.

## 11. Keamanan

- Passphrase tunggal (di-hash di env) → cookie `httpOnly`, `secure`, `sameSite=lax`, masa berlaku panjang (mis. 90 hari).
- Middleware menolak semua route kecuali `/login` bila cookie tidak valid.
- API key model hanya di server env; tidak pernah dikirim ke browser.
- Rate limit sederhana per sesi (mis. 60 pesan/jam) untuk menjaga kuota.
- `/login` di-throttle: maks 5 percobaan / 15 menit per IP; tanpa lockout permanen agar pemilik tidak terkunci dari datanya sendiri.
- Tidak ada data sensitif di log.

## 12. Biaya

- NVIDIA NIM: free credits dari build.nvidia.com; chat + embedding memakai key yang sama. Kalau kredit habis, model bisa diganti atau pindah provider lewat adapter.
- Embedding per pesan menambah satu panggilan kecil per giliran; biayanya recehan dibanding chat.
- Vercel & Supabase free tier cukup untuk satu pengguna.
- Risiko biaya utama bukan harga per token, tapi kebocoran akses — ditutup oleh passphrase + rate limit.

## 13. Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Filter model menolak percakapan akrab/romantis | Model NIM umumnya lebih longgar dari Gemini; tetap diprobe di awal, adapter siap pindah model |
| 429 / rate limit | Retry dengan backoff, antrean pesan, dan status yang jelas di UI — bukan error mentah |
| Memori salah atau aneh | Fakta bisa dilihat & dihapus; persona bisa diedit |
| Data hilang lagi | Supabase cloud + export otomatis harian ke repo privat + tombol export manual |
| Supabase free tier pause saat lama tidak dipakai | Export berkala; cukup buka seminggu sekali |
| UI mobile terasa sempit | Desain HP-first, uji di layar sempit sejak awal |
| Karakter terasa "generik" | Contoh dialog di prompt; uji gaya bicara sebelum dianggap selesai |

## 14. Milestone

1. **Fondasi** — repo, Next.js, schema Supabase, login passphrase, deploy pertama.
2. **Chat v0** — persona statis + NIM streaming, tanpa memori. Bisa dipakai dari HP.
3. **Memori** — simpan + embed pesan, retrieval, ringkasan otomatis, ekstraksi fakta, inject ke konteks.
4. **HP** — PWA, polish UI mobile, "Add to Home Screen".
5. **Pengaman** — export otomatis harian, rate limit, throttle login, halaman memori.
6. **Persona final** — wawancara, tulis `character.md`, uji gaya bicara, iterasi.

## 15. Yang diserahkan ke builder

- Pilihan library UI/komponen dan detail styling.
- Prompt engineering untuk persona, ringkasan, dan ekstraksi fakta.
- Struktur file dan penamaan internal.
- Nama proyek final dan nama karakter (sementara: `companion`).
- Detail rate limit dan masa berlaku cookie.

## 16. Keputusan yang sudah diambil pemilik

- Bentuk: website yang di-deploy, diakses dari HP.
- Akses: dikunci, satu pengguna.
- Bukan produk, bukan untuk orang lain.
- Ingin membangunnya sendiri, bukan memakai aplikasi jadi.
- Provider: **NVIDIA NIM**, bukan Gemini — Gemini sering 429.
- Memori: **pilihan B** — ingat cerita lama lewat retrieval, bukan cuma beberapa hari terakhir.

## 17. Keputusan builder (setelah builder check)

- **Probe filter lebih dulu.** Sebelum UI dibangun, uji register percakapan yang dimaksud terhadap model NIM yang dipilih. Kalau ditolak, adapter model kedua masuk v1, bukan v1.1.
- **Backup otomatis, bukan cuma tombol.** Cron harian mengekspor JSON ke repo GitHub privat. Alasan: kehilangan terakhir terjadi karena tidak ada backup, bukan karena tidak ada tombol.
- **Kegagalan memori tidak boleh senyap.** Tabel `memory_jobs` menyimpan status dan percobaan; kegagalan di-retry saat app dibuka dan statusnya terlihat di `/memory`.
- **Persona diedit dari dalam app**, tersimpan di DB dengan riwayat versi; repo hanya menyimpan seed.
- **Login:** throttle percobaan, tanpa lockout permanen.
- **Persona ikut di export** — itu artefak yang hilang terakhir kali.
- **Wawancara persona dijalankan bersama pemilik**, bukan sekadar menyerahkan template.
- **Cek ketentuan data NVIDIA NIM sebelum deploy** (apakah prompt disimpan/dipakai untuk training) dan catat hasilnya di README.
