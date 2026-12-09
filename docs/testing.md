# Pengujian Inventra

## Hasil lokal terakhir (9 Desember 2026)

Pada Node.js 24.15.0 dan pnpm 12.28.0, `pnpm test` selesai dengan **7 tes lulus, 0 gagal**. Tes dijalankan pada macOS dengan izin untuk membuka server sementara di `127.0.0.1`. Pemeriksaan sintaks `node --check` untuk modul utama dan JavaScript antarmuka juga lulus. Antarmuka belum diverifikasi secara visual di browser; Docker di Windows **BELUM DIUJI**.

## Pengujian otomatis lokal

Jalankan `pnpm test`. Pengujian menggunakan `node:test`, server HTTP sementara di `127.0.0.1`, dan SQLite di memori. Kasus yang diperiksa:

- Respons kesehatan dan angka awal dasbor.
- Validasi, tambah, ubah, dan nama kategori duplikat.
- Tambah, lihat, ubah, hapus, cari, dan filter barang.
- Penolakan hapus kategori yang masih dipakai barang.
- Peminjaman valid, pengurangan stok, penolakan stok tidak cukup, serta tanggal tidak valid.
- Pengembalian, pemulihan stok, dan penolakan pengembalian kedua.
- Data contoh dibuat sekali dan tetap tersimpan setelah basis data dibuka ulang.

## Uji manual

1. Jalankan `pnpm dev`, buka `http://localhost:3000`.
2. Periksa angka dasbor terhadap tabel barang.
3. Tambah kategori dan barang, cari barang, lalu filter kategori dan kondisi.
4. Pinjam beberapa unit; pastikan stok tersedia berkurang dan dasbor berubah.
5. Kembalikan barang; pastikan stok bertambah dan tombol pengembalian hilang.
6. Muat ulang halaman untuk memastikan data tersimpan.

## Docker

Konfigurasi Docker disediakan untuk laptop Windows dengan Docker Desktop dan berstatus **BELUM DIUJI**. Langkah verifikasi dan uji persistensi ada di README.
