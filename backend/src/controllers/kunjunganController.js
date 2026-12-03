import { randomUUID } from "node:crypto";
import pool from "../config/db.js";

export const educationOptions = [
  "SD/Sederajat", "SMP/Sederajat", "SMA/SMK/Sederajat", "D1/D2/D3", "D4/S1", "S2", "S3",
];
export const occupationOptions = [
  "Pelajar/Mahasiswa", "PNS/TNI/Polri", "Pegawai BUMN/BUMD", "Pegawai Swasta",
  "Wiraswasta", "Peneliti/Dosen", "Lainnya",
];
export const purposeOptions = [
  "Permintaan Data Statistik", "Konsultasi Statistik", "Rekomendasi Kegiatan Statistik",
  "Perpustakaan / Baca di Tempat", "Lainnya",
];

const requiredTextFields = [
  "nama", "email", "no_hp", "pendidikan_tertinggi", "pekerjaan_utama",
  "asal_instansi", "tujuan_kedatangan",
];
const validDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
  && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

export async function createKunjungan(req, res, next) {
  let client;
  try {
    const body = req.body ?? {};
    for (const field of requiredTextFields) {
      if (typeof body[field] !== "string" || !body[field].trim()) {
        return res.status(400).json({
          success: false,
          error: { code: "VALIDATION_ERROR", message: `${field.replaceAll("_", " ")} wajib diisi.` },
        });
      }
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
      return res.status(400).json({
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Format email tidak valid." },
      });
    }
    if (!educationOptions.includes(body.pendidikan_tertinggi)
      || !occupationOptions.includes(body.pekerjaan_utama)
      || !purposeOptions.includes(body.tujuan_kedatangan)) {
      return res.status(400).json({
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Pilihan pendidikan, pekerjaan, atau tujuan tidak valid." },
      });
    }
    const tanggal = body.tanggal_kedatangan || new Date().toISOString().slice(0, 10);
    if (!validDate(tanggal)) {
      return res.status(400).json({
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Tanggal kedatangan tidak valid." },
      });
    }

    client = await pool.connect();
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [tanggal]);
    const countResult = await client.query(
      `SELECT COALESCE(MAX(SUBSTRING(nomor_antrean FROM 3)::int), 0)::int AS total
       FROM kunjungan WHERE tanggal_kedatangan = $1`,
      [tanggal],
    );
    const nomorAntrean = `A-${String(countResult.rows[0].total + 1).padStart(3, "0")}`;
    const kodeUnik = randomUUID();
    const result = await client.query(
      `INSERT INTO kunjungan
        (kode_unik, nomor_antrean, nama, email, no_hp, pendidikan_tertinggi,
         pekerjaan_utama, asal_instansi, tanggal_kedatangan, tujuan_kedatangan, detail_keperluan)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING id, kode_unik, nomor_antrean, tanggal_kedatangan, status_antrean, waktu_daftar`,
      [
        kodeUnik, nomorAntrean, body.nama.trim(), body.email.trim(), body.no_hp.trim(),
        body.pendidikan_tertinggi, body.pekerjaan_utama, body.asal_instansi.trim(),
        tanggal, body.tujuan_kedatangan, typeof body.detail_keperluan === "string"
          ? body.detail_keperluan.trim() || null
          : null,
      ],
    );
    await client.query("COMMIT");
    req.io.emit("antrean_baru", result.rows[0]);
    return res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK");
    }
    return next(error);
  } finally {
    client?.release();
  }
}

export async function getQueueStatus(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT k.id, k.kode_unik, k.nomor_antrean, k.nama, k.tanggal_kedatangan,
              k.tujuan_kedatangan, k.status_antrean, k.waktu_daftar, k.waktu_selesai,
              (SELECT nomor_antrean FROM kunjungan
               WHERE tanggal_kedatangan = k.tanggal_kedatangan AND status_antrean = 'dilayani'
               ORDER BY waktu_daftar ASC, id ASC LIMIT 1) AS nomor_sedang_dilayani,
              (SELECT COUNT(*)::int FROM kunjungan depan
               WHERE depan.tanggal_kedatangan = k.tanggal_kedatangan
                 AND depan.status_antrean = 'menunggu'
                 AND (depan.waktu_daftar, depan.id) < (k.waktu_daftar, k.id)) AS antrean_di_depan
       FROM kunjungan k WHERE k.kode_unik = $1`,
      [req.params.kodeUnik],
    );
    if (!result.rows[0]) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Data antrean tidak ditemukan." },
      });
    }
    return res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    return next(error);
  }
}

export async function getQueueMonitor(_req, res, next) {
  try {
    const [today, summary, serving, waiting] = await Promise.all([
      pool.query("SELECT CURRENT_DATE::text AS tanggal"),
      pool.query(
        `SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE status_antrean = 'menunggu')::int AS menunggu,
                COUNT(*) FILTER (WHERE status_antrean = 'dilayani')::int AS dilayani,
                COUNT(*) FILTER (WHERE status_antrean = 'selesai')::int AS selesai
         FROM kunjungan WHERE tanggal_kedatangan = CURRENT_DATE`,
      ),
      pool.query(
        `SELECT nomor_antrean, tujuan_kedatangan FROM kunjungan
         WHERE tanggal_kedatangan = CURRENT_DATE AND status_antrean = 'dilayani'
         ORDER BY waktu_daftar ASC, id ASC LIMIT 1`,
      ),
      pool.query(
        `SELECT nomor_antrean FROM kunjungan
         WHERE tanggal_kedatangan = CURRENT_DATE AND status_antrean = 'menunggu'
         ORDER BY waktu_daftar ASC, id ASC LIMIT 6`,
      ),
    ]);

    return res.json({
      success: true,
      data: {
        tanggal: today.rows[0].tanggal,
        ringkasan: summary.rows[0],
        sedang_dilayani: serving.rows[0]?.nomor_antrean ?? null,
        tujuan_sedang_dilayani: serving.rows[0]?.tujuan_kedatangan ?? null,
        berikutnya: waiting.rows.map((row) => row.nomor_antrean),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getDashboard(req, res, next) {
  try {
    const [summary, visits] = await Promise.all([
      pool.query(
        `SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE status_antrean = 'menunggu')::int AS menunggu,
                COUNT(*) FILTER (WHERE status_antrean = 'dilayani')::int AS dilayani,
                COUNT(*) FILTER (WHERE status_antrean = 'selesai')::int AS selesai
         FROM kunjungan WHERE tanggal_kedatangan = CURRENT_DATE`,
      ),
      pool.query(
        `SELECT id, kode_unik, nomor_antrean, nama, email, no_hp, asal_instansi,
                tujuan_kedatangan, status_antrean, waktu_daftar
         FROM kunjungan WHERE tanggal_kedatangan = CURRENT_DATE
         ORDER BY waktu_daftar ASC, id ASC`,
      ),
    ]);
    return res.json({ success: true, data: { summary: summary.rows[0], kunjungan: visits.rows } });
  } catch (error) {
    return next(error);
  }
}

export async function updateQueueStatus(req, res, next) {
  try {
    const { status } = req.body ?? {};
    if (!["dilayani", "selesai"].includes(status)) {
      return res.status(400).json({
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Status harus 'dilayani' atau 'selesai'." },
      });
    }
    const result = await pool.query(
      `UPDATE kunjungan SET status_antrean = $1,
         waktu_selesai = CASE WHEN $1 = 'selesai' THEN NOW() ELSE NULL END
       WHERE id = $2 AND tanggal_kedatangan = CURRENT_DATE
         AND ((status_antrean = 'menunggu' AND $1 = 'dilayani')
           OR (status_antrean = 'dilayani' AND $1 = 'selesai'))
       RETURNING id, kode_unik, nomor_antrean, status_antrean, waktu_selesai`,
      [status, req.params.id],
    );
    if (!result.rows[0]) {
      const existing = await pool.query(
        "SELECT id FROM kunjungan WHERE id = $1 AND tanggal_kedatangan = CURRENT_DATE",
        [req.params.id],
      );
      const alreadyExists = Boolean(existing.rows[0]);
      return res.status(alreadyExists ? 409 : 404).json({
        success: false,
        error: {
          code: alreadyExists ? "INVALID_STATE" : "NOT_FOUND",
          message: alreadyExists
            ? "Status antrean sudah berubah. Muat ulang dashboard."
            : "Antrean hari ini tidak ditemukan.",
        },
      });
    }
    req.io.emit("status_diperbarui", result.rows[0]);
    return res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        error: { code: "ACTIVE_QUEUE_EXISTS", message: "Selesaikan antrean yang sedang dilayani sebelum memanggil pengunjung berikutnya." },
      });
    }
    return next(error);
  }
}

export async function repeatQueueCall(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT kode_unik, nomor_antrean, tujuan_kedatangan, NOW() AS waktu_panggil
       FROM kunjungan
       WHERE id = $1 AND tanggal_kedatangan = CURRENT_DATE
         AND status_antrean = 'dilayani'`,
      [req.params.id],
    );
    if (!result.rows[0]) {
      const existing = await pool.query(
        `SELECT status_antrean FROM kunjungan
         WHERE id = $1 AND tanggal_kedatangan = CURRENT_DATE`,
        [req.params.id],
      );
      const alreadyExists = Boolean(existing.rows[0]);
      return res.status(alreadyExists ? 409 : 404).json({
        success: false,
        error: {
          code: alreadyExists ? "INVALID_STATE" : "NOT_FOUND",
          message: alreadyExists
            ? "Antrean hanya dapat dipanggil ulang saat berstatus dilayani."
            : "Antrean hari ini tidak ditemukan.",
        },
      });
    }

    req.io.emit("antrean_dipanggil", result.rows[0]);
    return res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    return next(error);
  }
}

export async function getRekap(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const offset = (page - 1) * limit;
    const conditions = [];
    const values = [];
    const addCondition = (sql, value) => {
      values.push(value);
      conditions.push(sql.replace("?", `$${values.length}`));
    };

    if (req.query.tanggal_awal) {
      if (!validDate(req.query.tanggal_awal)) {
        return res.status(400).json({
          success: false,
          error: { code: "VALIDATION_ERROR", message: "tanggal_awal tidak valid." },
        });
      }
      addCondition("tanggal_kedatangan >= ?", req.query.tanggal_awal);
    }
    if (req.query.tanggal_akhir) {
      if (!validDate(req.query.tanggal_akhir)) {
        return res.status(400).json({
          success: false,
          error: { code: "VALIDATION_ERROR", message: "tanggal_akhir tidak valid." },
        });
      }
      addCondition("tanggal_kedatangan <= ?", req.query.tanggal_akhir);
    }
    if (req.query.tujuan_kedatangan) {
      addCondition("tujuan_kedatangan = ?", req.query.tujuan_kedatangan);
    }
    if (req.query.q) {
      values.push(`%${String(req.query.q).trim()}%`);
      conditions.push(`(nama ILIKE $${values.length} OR asal_instansi ILIKE $${values.length})`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM kunjungan ${where}`,
      values,
    );
    const rowsResult = await pool.query(
      `SELECT id, nomor_antrean, nama, email, no_hp, pendidikan_tertinggi, pekerjaan_utama,
              asal_instansi, tanggal_kedatangan::text AS tanggal_kedatangan,
              tujuan_kedatangan, detail_keperluan,
              status_antrean, waktu_daftar, waktu_selesai
       FROM kunjungan ${where}
       ORDER BY tanggal_kedatangan DESC, waktu_daftar DESC
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, limit, offset],
    );
    const total = countResult.rows[0].total;
    return res.json({
      success: true,
      data: { kunjungan: rowsResult.rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
    });
  } catch (error) {
    return next(error);
  }
}
