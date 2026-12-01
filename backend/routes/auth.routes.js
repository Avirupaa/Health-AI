import express from "express";
import {
  register,
  login,
  verifyEmail,
  resendVerificationEmail,
  getMe,
  updateProfile,
  deleteMyAccount,
  getDoctorsList,
  forgotPassword,
  resetPassword,
} from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/verify-email/:token", verifyEmail);
router.post("/resend-verification", resendVerificationEmail);
router.get("/me", protect, getMe);
router.patch("/me", protect, updateProfile);
router.patch("/profile", protect, updateProfile);
router.delete("/me", protect, deleteMyAccount);
router.delete("/profile", protect, deleteMyAccount);
router.get("/doctors", protect, getDoctorsList);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);

export default router;