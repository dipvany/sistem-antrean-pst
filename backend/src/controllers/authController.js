import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../config/db.js";

export async function login(req, res, next) {
  try {
    const { username, password } = req.body;
    if (typeof username !== "string" || typeof password !== "string" || !username.trim() || !password) {
      return res.status(400).json({
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Username dan password wajib diisi." },
      });
    }

    const result = await pool.query(
      "SELECT id, username, password_hash, nama_lengkap FROM admins WHERE username = $1",
      [username.trim()],
    );
    const admin = result.rows[0];
    if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
      return res.status(401).json({
        success: false,
        error: { code: "INVALID_CREDENTIALS", message: "Username atau password salah." },
      });
    }

    const token = jwt.sign(
      { id: admin.id, username: admin.username, namaLengkap: admin.nama_lengkap },
      process.env.JWT_SECRET,
      { expiresIn: "8h" },
    );
    return res.json({
      success: true,
      data: { token, admin: { id: admin.id, username: admin.username, namaLengkap: admin.nama_lengkap } },
    });
  } catch (error) {
    return next(error);
  }
}
