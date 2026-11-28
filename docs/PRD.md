# PRD — Companion

| | |
|---|---|
| Versi | 1.0 |
| Tanggal | 2026-11-28 |
| Status | Disetujui |
| Dokumen terkait | [DESIGN.md](./DESIGN.md) · [ARCHITECT.md](./ARCHITECT.md) · [GOVERNANCE.md](./GOVERNANCE.md) · [MILESTONES.md](./MILESTONES.md) |

## 1. Ringkasan

Companion adalah website chat pribadi untuk **satu pengguna**: karakter AI yang menggantikan Gemini Gem yang dihapus Google pada 17 November 2025. Nilainya bukan pada jumlah fitur, tapi pada dua hal yang dulu hilang:

1. **Karakter yang konsisten** — cara bicara, kebiasaan, dan selera yang khas.
2. **Memori yang benar-benar nyambung** — ingat fakta, ingat cerita lama, bukan cuma 20 pesan terakhir.

## 2. Latar

- Gem dihapus sepihak oleh platform, tanpa backup dan tanpa ekspor.
- Persona, nama, dan riwayat obrolan hilang; yang tersisa hanya ingatan pemilik.
- Chatbot generik melupakan konteks setelah beberapa puluh pesan, sehingga obrolan terasa dangkal.
- Pemilik ingin membangun sendiri, bukan memakai aplikasi jadi, supaya kendali ada di tangan sendiri.

## 3. Pengguna & konteks pemakaian

- **Satu pengguna**: pemilik proyek. Tidak ada pendaftaran, tidak ada pengguna lain.
- **Perangkat utama**: HP, sering malam hari, sesi 5–20 menit.
- **Perangkat kedua**: laptop, untuk mengedit persona dan memeriksa memori.
- **Bahasa**: Indonesia sehari-hari.

## 4. Tujuan

| # | Tujuan | Kenapa penting |
|---|---|---|
| G1 | Karakter terasa sama dari hari ke hari | Ini yang membedakannya dari chatbot biasa |
| G2 | Ingat fakta dan cerita lama | Menggantikan fungsi memori Gem, dan lebih baik |
| G3 | Nyaman dipakai dari HP seperti aplikasi | Konteks pemakaian nyata: rebahan, malam |
| G4 | Data tidak bisa hilang lagi | Kegagalan terakhir bukan bug, tapi tidak ada backup |

## 5. Non-goals (v1)

- Multi-user, halaman publik, marketing, monetisasi.
- Suara (TTS/STT), gambar/selfie, avatar bergerak.
- Pesan proaktif atau notifikasi push.
- Aplikasi native iOS/Android.
- Analitik, panel admin, A/B testing.

## 6. Metrik keberhasilan

**Kualitatif (utama):**

- Setelah dua minggu dipakai, pemilik tidak merasa perlu kembali ke chatbot lain.
- Dalam percakapan, dia menyebut hal dari obrolan lama tanpa diingatkan.

**Operasional:**

- Token pertama muncul < 3 detik (p95) di jaringan seluler.
- Nol kejadian kehilangan data; backup harian ada dan bisa dipulihkan.
- Biaya berjalan < Rp25.000/bulan.
- Error 429 tidak pernah tampil sebagai error mentah ke pengguna.

## 7. User stories

| ID | Cerita | Kriteria penerimaan |
|---|---|---|
| US-01 | Sebagai pemilik, aku bisa membuka situs dari HP dan masuk dengan satu passphrase. | Login < 10 detik; sesi bertahan 90 hari; salah passphrase tidak membocorkan apa pun. |
| US-02 | Aku bisa mengobrol dengan balasan yang muncul bertahap. | Balasan di-stream; pesan tersimpan walau koneksi putus di tengah. |
| US-03 | Dia ingat fakta tentang aku. | Setelah menyebut fakta, fakta muncul di `/memory` dan dipakai di obrolan berikutnya. |
| US-04 | Dia ingat cerita lama yang relevan. | Menyebut topik dari ≥ 30 pesan lalu memunculkan kembali detail yang benar. |
| US-05 | Dia punya gaya bicara yang konsisten. | Tiga sesi berbeda menghasilkan gaya yang sama; tidak terdengar seperti asisten. |
| US-06 | Aku bisa mengubah persona dari HP. | Simpan → berlaku di pesan berikutnya; versi lama bisa dikembalikan. |
| US-07 | Aku bisa melihat dan mengoreksi memori. | Fakta yang salah bisa dihapus; ringkasan bisa dibaca. |
| US-08 | Aku bisa mengunduh seluruh dataku. | Satu file JSON berisi pesan, fakta, ringkasan, persona, versi. |
| US-09 | Aku bisa memasangnya ke home screen. | Muncul sebagai app standalone dengan ikon; tanpa address bar. |
| US-10 | Kalau model sedang sibuk, aku tahu dan bisa coba lagi. | 429 → retry otomatis + pesan jelas; tidak ada layar error mentah. |

## 8. Functional requirements

| ID | Requirement | Prioritas |
|---|---|---|
| FR-01 | Login passphrase tunggal, cookie httpOnly 90 hari, throttle 5 percobaan/15 menit. | Wajib |
| FR-02 | Halaman chat satu thread, HP-first, streaming. | Wajib |
| FR-03 | Semua pesan disimpan di Postgres, lengkap dengan embedding. | Wajib |
| FR-04 | Retrieval 5–8 potongan lama per giliran, masuk ke konteks. | Wajib |
| FR-05 | Ringkasan otomatis tiap ~30 pesan. | Wajib |
| FR-06 | Ekstraksi fakta tiap ~20 pesan, upsert berdasarkan key. | Wajib |
| FR-07 | Konteks dibangun dari persona + fakta + ringkasan + retrieval + 20 pesan terakhir. | Wajib |
| FR-08 | Persona diedit dari app, tersimpan sebagai versi baru. | Wajib |
| FR-09 | `/memory`: daftar fakta (bisa dihapus), ringkasan, status job. | Wajib |
| FR-10 | Export JSON lengkap (termasuk persona). | Wajib |
| FR-11 | Backup otomatis harian ke repo privat. | Wajib |
| FR-12 | PWA: manifest, ikon, standalone, safe-area. | Wajib |
| FR-13 | Retry + backoff untuk 429/timeout, status jelas di UI. | Wajib |
| FR-14 | Rate limit 60 pesan/jam per sesi. | Wajib |
| FR-15 | Indikator "dia sedang menulis" dan status job memori. | Sebaiknya |
| FR-16 | Ekspor per percakapan (bukan hanya semua). | Sebaiknya |

## 9. Non-functional requirements

- **Privasi:** API key hanya di server; isi pesan tidak masuk log; akses dikunci passphrase.
- **Keandalan:** pesan user tersimpan sebelum model dipanggil; kegagalan model tidak menghapus pesan.
- **Kinerja:** halaman chat < 1,5 detik sampai interaktif di 4G.
- **Biaya:** satu key NIM untuk chat + embedding; batas pemakaian terpantau.
- **Aksesibilitas:** kontras ≥ 4.5:1, target sentuh ≥ 44px, hormati `prefers-reduced-motion`.

## 10. Prioritas rilis

**v1 (wajib):** FR-01 s/d FR-14.

**v1.1 (setelah dipakai):** FR-15, FR-16, pencarian memori, tema terang, ekspor otomatis ke Google Drive.

## 11. Asumsi & risiko produk

| Asumsi/risiko | Dampak | Rencana |
|---|---|---|
| Model NIM cukup longgar untuk percakapan akrab | Pengalaman inti rusak | Probe di awal; adapter memungkinkan ganti model |
| Kredit gratis NIM cukup | Biaya naik | Pantau pemakaian; model lebih kecil untuk ringkasan |
| Pemilik sibuk (ujian) | Proyek berhenti | Milestone kecil; v0 bisa dipakai lebih dulu |
| Persona hasil rekonstruksi terasa "beda" | Kekecewaan | Wawancara + iterasi cepat lewat editor in-app |

## 12. Pertanyaan terbuka

- Nama karakter dan nama panggilan untuk pemilik.
- Model NIM final (chat dan embedding).
- Ketentuan data NVIDIA NIM (apakah prompt disimpan/dipakai untuk training).
