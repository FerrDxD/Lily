# DESIGN — Companion

| | |
|---|---|
| Versi | 1.0 |
| Tanggal | 2026-11-28 |
| Status | Disetujui |
| Dokumen terkait | [PRD.md](./PRD.md) · [ARCHITECT.md](./ARCHITECT.md) |

## 1. Prinsip

1. **Tenang, bukan ramai.** Ini ruang untuk dua orang, bukan dashboard. Tidak ada badge, notifikasi merah, atau angka yang bersaing.
2. **HP dulu.** Semua keputusan layout diuji di lebar 360–390px sebelum desktop.
3. **Dia yang jadi pusat.** Nama dan pesan dia lebih menonjol daripada chrome aplikasi.
4. **Gelap dan hangat.** Dipakai malam hari; hindari putih terang dan biru dingin.
5. **Sedikit, tapi disengaja.** Satu aksen, satu jenis gerak, satu nada bicara.

## 2. Struktur layar

### Chat

```
┌────────────────────────────────┐
│  ◉  [Nama]                  ⋯  │  header, 56px, sticky
├────────────────────────────────┤
│                                │
│  ┌──────────────────────┐      │
│  │ pesan dia            │      │  bubble kiri, surface
│  └──────────────────────┘      │
│                                │
│         ┌──────────────────────┐
│         │ pesan kamu           │  bubble kanan, accent-soft
│         └──────────────────────┘
│                                │
│  ● ● ●                         │  indikator menulis
├────────────────────────────────┤
│ ┌────────────────────────────┐ │
│ │ tulis pesan…            ➤  │ │  composer, 52px, sticky
│ └────────────────────────────┘ │
└────────────────────────────────┘
```

- Satu thread, tanpa sidebar, tanpa daftar percakapan.
- Header hanya: avatar, nama, menu (⋯) berisi Memori, Persona, Export, Keluar.
- Composer menempel di bawah, menghormati `env(safe-area-inset-bottom)`.
- Pesan terbaru selalu di bawah; scroll mengikuti stream, kecuali pengguna sedang scroll ke atas.

### Login

Satu kolom, di tengah vertikal: nama, satu input passphrase, satu tombol. Tanpa lupa password, tanpa daftar.

### Memori

Daftar kartu: Fakta (dengan tombol hapus), Ringkasan (collapsible), Status job (ringkas, hanya bila ada yang gagal), waktu backup terakhir.

### Persona

Textarea besar berisi persona aktif, tombol **Simpan versi baru**, daftar versi sebelumnya dengan tanggal dan catatan.

## 3. Token warna

| Token | Nilai | Pemakaian |
|---|---|---|
| `--bg` | `#100E14` | Latar utama |
| `--surface` | `#181420` | Bubble dia, kartu |
| `--surface-2` | `#211A2B` | Composer, hover |
| `--border` | `#2C2436` | Garis halus |
| `--text` | `#F1EBF5` | Teks utama |
| `--muted` | `#A79BB2` | Metadata, placeholder |
| `--accent` | `#C79BE8` | Tombol kirim, tautan, fokus |
| `--accent-soft` | `#2A2035` | Bubble kamu |
| `--danger` | `#E58B8B` | Error, hapus |
| `--success` | `#8FD3B0` | Status aman |

Aturan: aksen maksimal satu elemen per layar. Jangan memakai aksen untuk teks panjang.

## 4. Tipografi

- **UI:** system sans (`-apple-system, "Segoe UI", Roboto, sans-serif`). Cepat, tidak perlu unduh font.
- **Nama karakter:** satu serif display opsional (mis. *Instrument Serif*) hanya untuk header dan layar login. Boleh fallback ke sans bila font gagal dimuat.
- Skala:

| Peran | Ukuran / tinggi baris | Berat |
|---|---|---|
| Nama karakter | 20 / 28 | 500 |
| Judul halaman | 24 / 32 | 600 |
| Isi pesan | 16 / 24 | 400 |
| Metadata | 13 / 18 | 400 |
| Tombol | 15 / 20 | 500 |

- Panjang baris pesan maksimal 72 karakter; bubble maksimal 78% lebar layar.

## 5. Spacing & bentuk

- Skala 4px: 4, 8, 12, 16, 20, 24, 32, 48.
- Jarak antar pesan: 8px; antar kelompok: 20px.
- Radius: bubble 18px (sudut dekat pengirim 6px), kartu 16px, composer 24px, tombol bulat 999px.
- Bayangan hampir tidak ada; kedalaman dari perbedaan surface, bukan shadow.

## 6. Komponen

### Bubble

- Dia: `--surface`, teks `--text`, rata kiri.
- Kamu: `--accent-soft`, teks `--text`, rata kanan.
- Tanpa avatar per pesan; avatar hanya di header.
- Waktu tidak ditampilkan per pesan; pemisah hari ("Kemarin", "12 Nov") muncul saat berganti hari.

### Composer

- Textarea auto-grow 1–5 baris, lalu scroll.
- Tombol kirim 44×44px, aktif hanya bila ada teks.
- Saat mengirim: teks dikosongkan, pesan langsung muncul (optimistic), status halus bila gagal.

### Indikator menulis

Tiga titik `--muted`, animasi opacity bergantian, 1,2 detik per siklus. Berhenti saat `done`.

### Error

Satu baris di atas composer, bukan modal: "Lagi ramai. Coba lagi?" dengan tombol **Coba**. Tidak pernah menampilkan kode error mentah.

### Empty state

Pesan pembuka dari karakter (satu kalimat, sesuai persona), bukan teks sistem. Di bawahnya tidak ada saran chip atau onboarding.

## 7. Gerak

- Durasi 120–180ms, `ease-out`.
- Pesan masuk: fade + geser 4px.
- Transisi halaman: fade 150ms; tanpa slide.
- Hormati `prefers-reduced-motion`: semua animasi menjadi opacity instan.

## 8. Nada bicara UI

- Bahasa Indonesia sehari-hari, huruf kecil untuk label pendek.
- Sapaan dan gaya karakter **berasal dari persona**, bukan dari UI.
- UI tidak pernah bercanda sendiri, tidak memakai emoji, tidak memanggil pengguna dengan sebutan sayang.
- Contoh: tombol "kirim", "simpan versi baru", "coba lagi", "hapus fakta".

## 9. Aksesibilitas

- Kontras teks utama ≥ 7:1; metadata ≥ 4.5:1.
- Target sentuh ≥ 44×44px, termasuk tombol hapus fakta.
- Fokus terlihat: outline 2px `--accent`, offset 2px.
- `aria-live="polite"` untuk pesan baru; fokus tetap di composer setelah kirim.
- Composer tidak tertutup keyboard; uji di iOS Safari dan Android Chrome.
- Semua ikon punya label teks atau `aria-label`.

## 10. Aset

- Avatar v1: lingkaran dengan inisial nama, latar `--accent-soft`. Tidak ada foto AI di v1.
- Ikon PWA: 192, 512, dan `maskable`; latar `--bg`, simbol sederhana.
- Tidak ada gambar dekoratif, ilustrasi, atau stiker di v1.
