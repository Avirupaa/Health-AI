import express from "express";
import {
  uploadMedicalReport,
  summarizeExistingReport,
  getMyReports,
  getReportById,
  getSignedPdfUrl,
} from "../controllers/report.controller.js";
import { protect, authorizeRoles } from "../middleware/auth.middleware.js";
import { uploadPdf } from "../middleware/upload.middleware.js";

const router = express.Router();

router.use(protect);

router.post("/upload", authorizeRoles("patient", "doctor"), uploadPdf.single("reportPdf"), uploadMedicalReport);
router.post("/:id/summarize", authorizeRoles("patient", "doctor"), summarizeExistingReport);
router.get("/", authorizeRoles("patient", "doctor"), getMyReports);
router.get("/:id", getReportById);
router.get("/:id/pdf-url", getSignedPdfUrl);

export default router;
