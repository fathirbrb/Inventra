# Progres Proyek Inventra

## Judul dan konsep

**Inventra — Sistem Informasi Manajemen Inventaris Barang** adalah aplikasi web ringan untuk organisasi mahasiswa, dibuat sebagai proyek UAP Praktikum Cloud Computing Universitas Lampung.

## Latar belakang dan tujuan

Pencatatan inventaris manual menyulitkan pemantauan stok, kondisi, lokasi, dan riwayat peminjaman. Inventra bertujuan menyediakan catatan terpusat yang mudah dipakai dan didemonstrasikan.

## Fitur dan arsitektur

Dasbor menampilkan statistik dari SQLite; pengguna dapat mengelola kategori dan barang, mencari serta memfilter barang, mencatat pinjam dan kembali. Browser berkomunikasi dengan Express melalui REST API. Express memakai `node:sqlite` tanpa server basis data terpisah. Rincian ada di [arsitektur](architecture.md).

## Struktur repositori GitHub

Repositori tujuan: [github.com/fathirbrb/Inventra](https://github.com/fathirbrb/Inventra). `public/` berisi antarmuka, `src/` server dan API, `test/` pengujian, `docs/` dokumentasi, sedangkan `Dockerfile` dan `compose.yaml` menyiapkan kontainer tunggal. `pnpm-lock.yaml` mengunci dependensi. Berkas basis data di `data/` tidak dilacak Git.

## Status implementasi

| Status | Cakupan |
| --- | --- |
| Direncanakan | Uji Docker dan persistensi volume di laptop Windows; unggah repositori ke GitHub setelah ditinjau. |
| Diimplementasikan | Skema dan data contoh SQLite, API kategori/barang/peminjaman/dasbor, antarmuka responsif, tes otomatis, konfigurasi Docker, dokumentasi. |
| Diuji | Pengujian lokal melalui `pnpm test`: 7 tes lulus, 0 gagal pada 9 Desember 2026. Rincian ada di `docs/testing.md`. |

## Rencana Dockerisasi

Satu image Node.js 24 memuat Express dan antarmuka. Compose memetakan `localhost:8080` ke port kontainer 3000 dan memasang volume `inventra_data` untuk SQLite. Pelaksanaan di Windows: **BELUM DIUJI**.

## Langkah berikutnya

1. Jalankan dan uji Docker Compose pada laptop Windows.
2. Periksa persistensi data setelah kontainer dibuat ulang.
3. Tinjau README, isi anggota kelompok dan URL repositori, lalu unggah ke GitHub.

## Saran susunan presentasi lima slide

1. **Gambaran proyek:** judul, masalah, solusi, dan pengguna sasaran.
2. **Fitur dan progres:** demonstrasi dasbor, barang, kategori, peminjaman; status implementasi dan pengujian.
3. **Arsitektur sistem:** browser → Express → SQLite, transaksi stok, volume persisten.
4. **Struktur repositori GitHub:** folder utama, Dockerfile, Compose, lockfile, dan dokumentasi.
5. **Langkah berikutnya:** uji Docker di Windows, verifikasi persistensi, dan unggah repositori.
