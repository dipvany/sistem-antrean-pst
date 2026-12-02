import { Router } from "express";
import { login } from "../controllers/authController.js";
import {
  createKunjungan,
  getDashboard,
  getQueueMonitor,
  getQueueStatus,
  getRekap,
  repeatQueueCall,
  updateQueueStatus,
} from "../controllers/kunjunganController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/kunjungan", createKunjungan);
router.get("/kunjungan/monitor", getQueueMonitor);
router.get("/kunjungan/status/:kodeUnik", getQueueStatus);
router.post("/auth/login", login);
router.get("/admin/dashboard", authMiddleware, getDashboard);
router.patch("/admin/kunjungan/:id/status", authMiddleware, updateQueueStatus);
router.post("/admin/kunjungan/:id/panggil", authMiddleware, repeatQueueCall);
router.get("/admin/rekap", authMiddleware, getRekap);

export default router;
