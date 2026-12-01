import "dotenv/config";
import { createServer } from "node:http";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { Server } from "socket.io";
import pool from "./config/db.js";
import apiRouter from "./routes/api.js";

if (!process.env.DATABASE_URL || !process.env.JWT_SECRET) {
  throw new Error("DATABASE_URL dan JWT_SECRET harus diatur di backend/.env.");
}

const app = express();
const httpServer = createServer(app);
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim());
const io = new Server(httpServer, {
  cors: { origin: allowedOrigins, methods: ["GET", "POST", "PATCH"] },
});

app.use(helmet());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "20kb" }));
app.use((req, _res, next) => {
  req.io = io;
  next();
});
app.get("/api/health", async (_req, res, next) => {
  try {
    await pool.query("SELECT 1");
    return res.json({ success: true, data: { status: "ok" } });
  } catch (error) {
    return next(error);
  }
});
app.use("/api", apiRouter);
app.use((_req, res) => res.status(404).json({
  success: false,
  error: { code: "NOT_FOUND", message: "Endpoint tidak ditemukan." },
}));
app.use((error, _req, res, _next) => {
  console.error(error);
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500
    ? error.status
    : 500;
  const isPayloadError = status === 413;
  return res.status(status).json({
    success: false,
    error: {
      code: status === 400 ? "INVALID_REQUEST" : isPayloadError ? "PAYLOAD_TOO_LARGE" : "INTERNAL_SERVER_ERROR",
      message: status === 400
        ? "Permintaan JSON tidak valid."
        : isPayloadError
          ? "Ukuran permintaan melebihi batas."
          : "Terjadi kesalahan pada server.",
    },
  });
});

const port = Number(process.env.PORT) || 5000;
httpServer.listen(port, () => {
  console.log(`PST Pesawaran API listening on port ${port}`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    httpServer.close(() => {
      pool.end().finally(() => process.exit(0));
    });
  });
}
