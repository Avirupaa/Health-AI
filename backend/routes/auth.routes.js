import express from "express";
import {
  register,
  login,
  verifyEmail,
  getMe,
  updateProfile,
  deleteMyAccount,
  getDoctorsList,
  forgotPassword,
  resetPassword,
  resendVerification,
  deleteAccount,
} from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/verify-email/:token", verifyEmail);
router.post("/resend-verification", resendVerification);
router.get("/me", protect, getMe);
router.patch("/me", protect, updateProfile);
router.patch("/profile", protect, updateProfile);
router.delete("/me", protect, deleteMyAccount);
router.delete("/profile", protect, deleteMyAccount);
router.get("/doctors", protect, getDoctorsList);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);
router.delete("/delete-account", protect, deleteAccount);

export default router;