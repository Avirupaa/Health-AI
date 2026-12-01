import express from "express";
import {
  register,
  login,
  getMe,
  updateProfile,
  getDoctorsList,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification,
  deleteAccount,
} from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, getMe);
router.patch("/me", protect, updateProfile);
router.patch("/profile", protect, updateProfile);
router.get("/doctors", protect, getDoctorsList);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);
router.get("/verify-email/:token", verifyEmail);
router.post("/resend-verification", resendVerification);
router.delete("/delete-account", protect, deleteAccount);

export default router;