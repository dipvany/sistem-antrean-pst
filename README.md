# Sistem Buku Tamu & Antrean PST BPS Kabupaten Pesawaran

Monorepo aplikasi dengan API Express/PostgreSQL dan frontend React/Vite. Antrean diperbarui melalui Socket.IO, dengan polling lima detik di halaman pengunjung. Gunakan Node.js 20 atau lebih baru.

## Persiapan

1. Siapkan PostgreSQL dan buat database:

   ```sql
   CREATE DATABASE db_pst_pesawaran;
   ```

2. Salin `backend/.env.example` ke `backend/.env`, lalu sesuaikan `DATABASE_URL`, `JWT_SECRET`, `PORT`, dan `CLIENT_URL`. Ubah `ADMIN_PASSWORD` sebelum menjalankan seed di lingkungan publik.
3. Salin `frontend/.env.example` ke `frontend/.env`. Atur `VITE_API_URL` jika API tidak berjalan di `http://localhost:5000/api`.
4. Dari folder proyek, pasang dependensi dan siapkan database:

   ```powershell
   npm install
   npm run db:setup --workspace pst-pesawaran-backend
   npm run db:seed --workspace pst-pesawaran-backend
   ```

   Seed membuat akun awal `admin` dengan password `admin123` secara default; nilai `ADMIN_PASSWORD` di environment dapat digunakan untuk menetapkan password lain saat seed pertama kali dijalankan.

5. Jalankan backend dan frontend pada dua terminal:

   ```powershell
   npm run dev:backend
   npm run dev:frontend
   ```

Frontend tersedia di `http://localhost:5173`, dan endpoint pemeriksaan backend di `http://localhost:5000/api/health`.
Tampilan antrean untuk monitor tersedia di `http://localhost:5173/monitor` dan dapat dibuka dari tombol **Tampilan monitor** pada dashboard petugas.
Panel admin menggunakan sidebar dengan menu **Beranda** (`/admin/dashboard`), **Kelola Antrean** (`/admin/antrean`), dan **Rekap Pengunjung** (`/admin/rekap`).

## Struktur

- `backend/src/db/schema.sql`: tabel dan indeks PostgreSQL.
- `backend/src/controllers/`: endpoint login, pendaftaran, antrean, dashboard, dan rekap.
- `backend/prisma/seed.js`: seed akun admin default.
- `frontend/src/pages/`: formulir tamu, status antrean, login, dashboard, dan rekap.
- Halaman monitor publik hanya menampilkan nomor antrean dan ringkasan layanan, tanpa data pribadi pengunjung.

Filter rekap dapat diekspor sebagai CSV atau Excel. Ekspor memuat seluruh hasil filter, tidak hanya halaman tabel yang sedang ditampilkan.
