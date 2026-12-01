import "dotenv/config";
import bcrypt from "bcrypt";
import pool from "../src/config/db.js";

try {
  const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD || "admin123", 12);
  await pool.query(
    `INSERT INTO admins (username, password_hash, nama_lengkap)
     VALUES ($1, $2, $3)
     ON CONFLICT (username) DO NOTHING`,
    ["admin", passwordHash, "Administrator PST Pesawaran"],
  );
  console.log("Default admin account is ready. Set ADMIN_PASSWORD before seeding public environments.");
} catch (error) {
  console.error("Failed to seed default admin:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
