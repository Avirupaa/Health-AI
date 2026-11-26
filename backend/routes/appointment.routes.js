import express from "express";
import {
  createAppointment,
  getAppointments,
  updateAppointmentStatus,
} from "../controllers/appointment.controller.js";
import { protect, authorizeRoles } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect); // All appointment routes require login

router.post("/", authorizeRoles("patient"), createAppointment);
router.get("/", getAppointments);
router.patch("/:id/status", updateAppointmentStatus);

export default router;