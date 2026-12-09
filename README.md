# Inventra — Sistem Informasi Manajemen Inventaris Barang

Inventra adalah aplikasi web ringan untuk mencatat inventaris organisasi mahasiswa. Proyek ini disiapkan untuk UAP Praktikum Cloud Computing Universitas Lampung.

## Masalah dan solusi

Catatan inventaris manual membuat jumlah barang, kondisi, lokasi, dan peminjaman sulit dipantau. Inventra menyimpan seluruh data dalam SQLite dan menampilkan stok serta riwayat peminjaman melalui satu aplikasi web.

## Fitur

- Dasbor: jumlah jenis barang, total unit, stok tersedia, unit dipinjam, dan aktivitas terbaru.
- Barang: tambah, lihat, ubah, hapus, cari, serta filter kategori dan kondisi.
- Kategori: tambah, lihat, ubah, dan hapus jika tidak dipakai barang.
- Peminjaman: catat peminjam, barang, jumlah, tanggal pinjam, perkiraan kembali, dan pengembalian.
- Validasi stok dan transaksi SQLite agar peminjaman serta pengembalian konsisten.
- Data contoh otomatis saat berkas basis data baru dibuat.

## Teknologi dan arsitektur

HTML5, CSS3, JavaScript murni, Node.js 24, Express 5, `node:sqlite`, dan pnpm 12.28.0. Tidak ada proses build frontend atau server basis data terpisah.

```mermaid
flowchart LR
    A[Browser] --> B[Express: halaman dan REST API]
    B --> C[Aturan bisnis dan transaksi]
    C --> D[(SQLite)]
```

## Struktur proyek

```text
public/              Antarmuka HTML, CSS, JavaScript
src/index.js         Titik masuk server
src/app.js           Konfigurasi Express dan penanganan galat
src/database.js      Skema SQLite, transaksi, dan data contoh
src/routes/api.js    Endpoint REST dan aturan bisnis
test/                Pengujian API otomatis
data/                Basis data lokal (tidak dilacak Git)
docs/                Arsitektur, progres, dan pengujian
Dockerfile           Resep image aplikasi
compose.yaml         Kontainer tunggal dan volume data
.env.example         Contoh konfigurasi lokal
pnpm-lock.yaml       Kunci versi dependensi
```

## Menjalankan secara lokal

Prasyarat: Node.js 24 dan pnpm 12.28.0. Gunakan pnpm untuk seluruh pengelolaan dependensi.

```sh
pnpm install
pnpm dev
```

Buka `http://localhost:3000`. Untuk menjalankan tanpa mode pemantauan, gunakan `pnpm start`. Aplikasi otomatis membuat `data/inventra.db` beserta data contoh pada peluncuran pertama. Salin `.env.example` menjadi `.env` jika ingin mengubah `PORT`, `HOST`, atau `DATABASE_PATH`. Jangan masukkan `.env` ke repositori.

## Pengujian

```sh
pnpm test
```

Tes memeriksa endpoint kesehatan, kategori, CRUD barang, pencarian/filter, transaksi peminjaman, stok, penolakan stok berlebih, dan pencegahan pengembalian ganda. Lihat [panduan pengujian](docs/testing.md) untuk pemeriksaan manual.

## Docker di laptop Windows — BELUM DIUJI

Konfigurasi disiapkan untuk Windows dengan Docker Desktop; **belum dijalankan atau diverifikasi**. Jangan menjalankan Docker pada MacBook pengembangan proyek ini.

Image Docker adalah paket aplikasi dan dependensi yang dibuat dari `Dockerfile`. Kontainer adalah proses yang berjalan dari image tersebut. Docker Compose membaca `compose.yaml` untuk membuat satu kontainer aplikasi, pemetaan port, dan volume data. `pnpm install --frozen-lockfile --prod` memasang dependensi dari lockfile di dalam image; `pnpm start` menjalankan Express.

Pada PowerShell di folder proyek:

```powershell
docker compose build
docker compose up -d --build
docker compose ps
docker compose logs -f inventra
```

Buka `http://localhost:8080`. Port `127.0.0.1:8080` di komputer dipetakan ke port `3000` dalam kontainer. Express mendengarkan `0.0.0.0` di dalam kontainer agar pemetaan port bekerja.

Perintah pengelolaan:

```powershell
docker compose stop
docker compose start
docker compose restart inventra
docker compose down
```

Volume bernama `inventra_data` dipasang pada `/app/data`; SQLite memakai `/app/data/inventra.db`. `docker compose down` menghapus kontainer tetapi mempertahankan volume. Untuk menguji persistensi, tambahkan barang melalui web, jalankan `docker compose down` lalu `docker compose up -d`, dan periksa apakah barang masih ada. **Jangan gunakan `docker compose down -v`** bila data ingin dipertahankan, karena opsi `-v` menghapus volume.

### Pemecahan masalah Docker

| Gejala | Pemeriksaan |
| --- | --- |
| Halaman tidak terbuka | Jalankan `docker compose ps`, lihat status dan log, lalu periksa apakah port 8080 sudah dipakai aplikasi lain. |
| Build gagal saat mengunduh paket | Periksa koneksi internet Windows, lalu ulangi `docker compose build`. |
| Aplikasi gagal menulis basis data | Periksa log dan pastikan volume `inventra_data` terpasang pada `/app/data`. |
| Data tampak kembali ke contoh | Periksa nilai `DATABASE_PATH` dan volume; data contoh hanya dibuat untuk berkas basis data baru. |

## API dan batasan

Endpoint tersedia di `/api/health`, `/api/dashboard`, `/api/items`, `/api/categories`, dan `/api/loans`. Perubahan data menggunakan POST, PUT, atau DELETE. API mengembalikan `{ "data": ... }` saat berhasil dan `{ "error": "..." }` saat gagal.

Versi MVP ini belum memiliki login dan hak akses. Gunakan untuk demonstrasi pada jaringan tepercaya. Barang yang sudah memiliki riwayat peminjaman tidak dapat dihapus agar riwayat tetap utuh.

## Dokumentasi

- [Arsitektur](docs/architecture.md)
- [Progres dan rancangan presentasi](docs/progress.md)
- [Pengujian](docs/testing.md)

## Anggota kelompok

| Nama | NPM | Peran |
| --- | --- | --- |
| [Nama anggota 1] | [NPM] | [Peran] |
| [Nama anggota 2] | [NPM] | [Peran] |
| [Nama anggota 3] | [NPM] | [Peran] |

URL repositori GitHub: [github.com/fathirbrb/Inventra](https://github.com/fathirbrb/Inventra).
