# Arsitektur Inventra

Inventra memakai satu proses Node.js. Express menyajikan berkas HTML, CSS, dan JavaScript sekaligus API REST. `node:sqlite` menyimpan kategori, barang, dan peminjaman dalam satu berkas. Tidak diperlukan server basis data terpisah.

```mermaid
flowchart LR
    B[Browser] --> E[Express 5: antarmuka dan API]
    E --> L[Validasi dan aturan bisnis]
    L --> S[(SQLite: inventra.db)]
```

## Alur data

1. Browser meminta data dari `/api/*` dan menampilkan respons JSON.
2. API memvalidasi masukan serta memakai pernyataan SQL berparameter.
3. Saat peminjaman, transaksi `BEGIN IMMEDIATE` mengurangi stok dan menulis catatan secara atomik. Jika stok tidak cukup, transaksi dibatalkan.
4. Saat pengembalian, transaksi mencatat tanggal serta menaikkan stok sekali saja.
5. Kunci asing, indeks, batasan unik, dan batasan `CHECK` menjaga konsistensi data.

## Penyimpanan

Lokal: `./data/inventra.db`, dapat diubah lewat `DATABASE_PATH`. Saat memakai Docker Compose di Windows, volume bernama `inventra_data` dipasang pada `/app/data`; berkas SQLite berada di `/app/data/inventra.db`. Menghapus kontainer tidak menghapus volume tersebut.

## Batasan saat ini

MVP ini tidak menyediakan akun pengguna atau hak akses. Untuk demonstrasi, jalankan di komputer tepercaya dan jangan membuka port ke internet publik. Satu proses aplikasi mengakses satu berkas SQLite.
