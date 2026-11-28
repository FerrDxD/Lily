# GOVERNANCE — Companion

| | |
|---|---|
| Versi | 1.0 |
| Tanggal | 2026-11-28 |
| Status | Disetujui |
| Dokumen terkait | [PRD.md](./PRD.md) · [DESIGN.md](./DESIGN.md) · [ARCHITECT.md](./ARCHITECT.md) · [MILESTONES.md](./MILESTONES.md) |

Dokumen ini mengatur siapa memutuskan apa, bagaimana dokumen berubah, dan bagaimana data pribadi dijaga. Proyek ini kecil, jadi governansinya juga kecil — tujuannya mencegah dua hal: keputusan yang hilang jejak, dan data yang hilang lagi.

## 1. Peran

| Peran | Siapa | Wewenang |
|---|---|---|
| **Owner** | Pemilik proyek | Semua keputusan produk, persona, biaya, dan data. Suara terakhir. |
| **Builder** | Agen AI / pengembang | Implementasi, test, dokumen teknis. Tidak mengubah scope tanpa persetujuan. |
| **Reviewer** | Agen independen / diri sendiri di waktu lain | Menilai diff, memeriksa risiko, memastikan Definition of Done. |

Satu orang boleh memegang lebih dari satu peran, tapi keputusan owner tidak didelegasikan ke builder.

## 2. Sumber kebenaran

Urutan prioritas saat dokumen bertentangan:

1. **PRD** — apa yang dibangun dan kenapa.
2. **DESIGN** — bagaimana tampilannya.
3. **ARCHITECT** — bagaimana dibangun.
4. **MILESTONES** — kapan dan dalam urutan apa.

Aturan penyelesaian:

- Pertentangan soal **scope/fitur** → PRD menang.
- Pertentangan soal **tampilan** → DESIGN menang.
- Pertentangan soal **teknis** → ARCHITECT menang.
- Pertentangan soal **urutan** → MILESTONES menang.

Dokumen yang kalah diperbaiki, bukan diabaikan.

## 3. Perubahan dokumen

- Setiap dokumen punya **versi** dan **tanggal** di kepala.
- Perubahan kecil (typo, perjelas kalimat): naikkan versi patch (1.0 → 1.0.1), tanpa changelog panjang.
- Perubahan perilaku (fitur, alur, data): naikkan versi minor (1.0 → 1.1) dan catat di **Changelog** di bawah.
- Perubahan yang membatalkan keputusan sebelumnya: naikkan versi mayor (1.x → 2.0) dan tulis alasannya.
- Perubahan scope wajib disetujui owner sebelum kode ditulis.

## 4. Keputusan arsitektur (ADR)

Keputusan yang sulit dibalik ditulis sebagai ADR ringan di `docs/adr/NNNN-judul.md`:

```
# NNNN — Judul
Tanggal:
Status: usul | diterima | diganti
Konteks:
Keputusan:
Alternatif yang ditolak:
Konsekuensi:
```

ADR wajib untuk: ganti provider model, ganti database, ubah skema memori, ubah model auth, ubah target backup.

## 5. Kebijakan data & privasi

**Yang disimpan:** isi pesan, embedding, fakta, ringkasan, versi persona, metadata job, catatan percobaan login.

**Di mana:** Supabase Postgres (region terdekat), backup JSON di repo GitHub privat.

**Siapa yang bisa membaca:** hanya pemilik, lewat passphrase. Tidak ada pihak ketiga, tidak ada analytics.

**Retensi:** data disimpan sampai pemilik menghapusnya. Tidak ada penghapusan otomatis.

**Yang tidak boleh:**

- Isi pesan di log, error message, atau commit.
- Data pribadi di repo publik.
- API key di client atau di screenshot.

**Model pihak ketiga:** pesan dikirim ke NVIDIA NIM untuk diproses. Ketentuan data NIM wajib diverifikasi dan dicatat di README sebelum dipakai rutin.

## 6. Backup & pemulihan

| Parameter | Nilai |
|---|---|
| Frekuensi | Harian (cron Vercel) |
| Target | Repo GitHub privat, satu file JSON per hari |
| Retensi backup | 30 file terakhir |
| RPO (kehilangan maksimal) | 24 jam |
| RTO (waktu pemulihan) | < 1 jam |
| Backup manual | Tombol Export kapan saja |

Pemulihan:

1. Unduh file backup terbaru.
2. Impor ke Supabase lewat skrip `scripts/restore.ts` (dibuat di M4).
3. Verifikasi jumlah pesan, fakta, dan persona aktif.
4. Catat insiden di changelog dokumen ini.

## 7. Playbook insiden

| Insiden | Tindakan pertama | Tindakan berikutnya |
|---|---|---|
| Data hilang / terhapus | Hentikan penulisan; cek backup terbaru | Restore; verifikasi; catat penyebab |
| Key NIM bocor | Rotasi key di NVIDIA | Ganti env; cek pemakaian tidak wajar |
| Cookie/secret bocor | Ganti `COOKIE_SECRET` (semua sesi keluar) | Audit akses |
| 429 berulang | Turunkan rate limit sementara | Ganti model / tambah backoff |
| Supabase down | Tampilkan status jelas di UI | Tunggu pulih; jangan menulis buffer lokal |
| Backup gagal 2 hari | Jalankan export manual | Perbaiki token/izin repo |

## 8. Biaya

- Anggaran: **Rp25.000/bulan** (di luar kuota gratis).
- Pemakaian diperiksa mingguan: jumlah pesan, panggilan embedding, panggilan ringkasan.
- Melebihi anggaran dua minggu berturut-turut = evaluasi model, bukan menaikkan anggaran otomatis.

## 9. Kualitas

Definition of Done ada di [AGENTS.md](./AGENTS.md#9-definition-of-done). Ringkasnya:

- Kriteria penerimaan terpenuhi.
- Test relevan lulus; typecheck dan lint bersih.
- Tidak ada secret/data pribadi di diff.
- Diuji di viewport HP.
- Dokumen diperbarui bila perilaku berubah.

## 10. Ritme

| Kapan | Apa |
|---|---|
| Setiap selesai milestone | Perbarui MILESTONES, cek backup, baca `/memory` |
| Mingguan | Cek biaya, cek job gagal, baca satu ringkasan lama |
| Sebelum perubahan besar | Tulis/ubah ADR bila keputusan sulit dibalik |
| Setelah insiden | Isi playbook + changelog dokumen ini |

## 11. Changelog dokumen

| Tanggal | Versi | Perubahan |
|---|---|---|
| 2026-11-28 | 1.0 | Dokumen dibuat bersama PRD, ARCHITECT, DESIGN, MILESTONES |
