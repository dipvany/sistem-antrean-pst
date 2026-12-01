CREATE TABLE IF NOT EXISTS admins (
  id SERIAL PRIMARY KEY,
  username VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  nama_lengkap VARCHAR(150) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS kunjungan (
  id SERIAL PRIMARY KEY,
  kode_unik VARCHAR(36) UNIQUE NOT NULL,
  nomor_antrean VARCHAR(20) NOT NULL,
  nama VARCHAR(150) NOT NULL,
  email VARCHAR(254) NOT NULL,
  no_hp VARCHAR(30) NOT NULL,
  pendidikan_tertinggi VARCHAR(50) NOT NULL,
  pekerjaan_utama VARCHAR(100) NOT NULL,
  asal_instansi VARCHAR(200) NOT NULL,
  tanggal_kedatangan DATE NOT NULL DEFAULT CURRENT_DATE,
  tujuan_kedatangan VARCHAR(100) NOT NULL,
  detail_keperluan TEXT,
  status_antrean VARCHAR(20) NOT NULL DEFAULT 'menunggu'
    CHECK (status_antrean IN ('menunggu', 'dilayani', 'selesai')),
  waktu_daftar TIMESTAMP NOT NULL DEFAULT NOW(),
  waktu_selesai TIMESTAMP,
  UNIQUE (tanggal_kedatangan, nomor_antrean)
);

CREATE INDEX IF NOT EXISTS idx_kunjungan_tanggal_status
  ON kunjungan (tanggal_kedatangan, status_antrean);
CREATE INDEX IF NOT EXISTS idx_kunjungan_tanggal_daftar
  ON kunjungan (tanggal_kedatangan, waktu_daftar, id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_kunjungan_satu_dilayani_per_hari
  ON kunjungan (tanggal_kedatangan)
  WHERE status_antrean = 'dilayani';
