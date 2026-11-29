# Kebijakan Keamanan

## Mendukung keamanan proyek ini

Companion adalah proyek pribadi untuk satu pengguna. Jika Anda menemukan masalah keamanan, harap laporkan langsung ke pemilik proyek melalui **GitHub Issues** di repositori ini.

Jangan membuka masalah keamanan dalam bentuk pull request. Berikan detail yang cukup sehingga pemilik dapat mengevaluasi dan memperbaiki masalah tersebut.

## Kebijakan pengungkapan

Pemilik proyek akan berusaha menanggapi laporan keamanan dalam waktu yang wajar. Namun, karena ini adalah proyek pribadi yang dikelola oleh satu orang, tidak ada jaminan waktu tanggapan yang spesifik.

Jangan mengungkapkan masalah keamanan secara publik sebelum pemilik proyek memiliki kesempatan untuk meninjau dan memperbaikinya.

## Tanggung jawab pengguna

Pengguna proyek ini bertanggung jawab untuk:

- Menyimpan `NIM_API_KEY`, `SUPABASE_SERVICE_KEY`, dan `APP_PASSPHRASE_HASH` dengan aman
- Tidak membagikan passphrase atau cookie sesi kepada siapa pun
- Memastikan `.env` tidak di-commit ke repositori (sudah di-`.gitignore`)
- Memeriksa ketentuan data NVIDIA NIM sebelum mengirim data pribadi ke model (lihat `docs/GOVERNANCE.md` §5)

## Tabel versi yang didukung

| Versi | Didukung |
|-------|----------|
| v1.0  | ✅       |

Versi lama tidak didukung lagi.

## Contak

Jika Anda memiliki pertanyaan mengenai kebijakan keamanan ini, buka issue di repositori ini.
