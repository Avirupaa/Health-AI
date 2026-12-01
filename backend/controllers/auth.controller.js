import jwt from "jsonwebtoken";
import User from "../models/User.model.js";
import Report from "../models/Report.model.js";
import ReportChunk from "../models/ReportChunk.model.js";
import Appointment from "../models/Appointment.model.js";
import { ApiError } from "../utils/ApiError.js";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import {
  sendPasswordResetEmail,
  sendVerificationEmail,
} from "../services/notifications/email.service.js";
import { validatePersonName } from "../utils/validation.js";

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

const serializeUser = (user) => ({
  _id: user._id,
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  specialization: user.specialization,
  age: user.age,
  dob: user.dob,
  gender: user.gender,
  isEmailVerified: user.isVerified !== false,
  isVerified: user.isVerified !== false,
  createdAt: user.createdAt,
});

function createEmailVerificationToken(user) {
  const rawToken = crypto.randomBytes(32).toString("hex");
  user.emailVerifyToken = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");
  user.emailVerifyExpire = Date.now() + 24 * 60 * 60 * 1000;
  return rawToken;
}

function parseAndValidateDob(rawDob) {
  if (!rawDob) return { valid: true, value: undefined };
  const date = new Date(rawDob);
  if (isNaN(date.getTime())) {
    return { valid: false, message: "Please provide a valid date of birth" };
  }
  const now = new Date();
  if (date > now) {
    return { valid: false, message: "Date of birth cannot be in the future" };
  }
  if (date.getUTCFullYear() < 1900) {
    return { valid: false, message: "Please enter a valid date of birth" };
  }
  return { valid: true, value: date };
}

function computeAge(dob) {
  if (!dob) return undefined;
  const today = new Date();
  let age = today.getUTCFullYear() - dob.getUTCFullYear();
  const m = today.getUTCMonth() - dob.getUTCMonth();
  if (m < 0 || (m === 0 && today.getUTCDate() < dob.getUTCDate())) {
    age--;
  }
  return age >= 0 ? age : undefined;
}

// POST /api/auth/register
export const register = async (req, res, next) => {
  try {
    const { name, email, password, role, specialization, age, dob, gender } = req.body;

    if (!name || !email || !password) {
      return next(new ApiError(400, "Name, email, and password are required"));
    }

    const normalizedEmail = email.toLowerCase().trim();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return next(new ApiError(400, "Please provide a valid email address"));
    }

    const userRole = role === "doctor" ? "doctor" : "patient";
    const nameLabel = userRole === "doctor" ? "Doctor name" : "Patient name";
    const nameCheck = validatePersonName(name, nameLabel);
    if (!nameCheck.valid) {
      return next(new ApiError(400, nameCheck.message));
    }

    const dobCheck = parseAndValidateDob(dob);
    if (!dobCheck.valid) {
      return next(new ApiError(400, dobCheck.message));
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return next(new ApiError(400, "An account with this email already exists"));
    }

    const resolvedAge = dobCheck.value ? computeAge(dobCheck.value) : age;

    const user = new User({
      name: nameCheck.value,
      email: normalizedEmail,
      password,
      role: userRole,
      specialization: userRole === "doctor" ? (specialization || "").trim() : "",
      age: resolvedAge,
      dob: dobCheck.value,
      gender,
      isVerified: false,
    });

    const verificationToken = createEmailVerificationToken(user);
    await user.save();

    const verifyUrl = `${process.env.CLIENT_URL || "http://localhost:5173"}/verify-email/${verificationToken}`;
    let emailSent = true;
    try {
      await sendVerificationEmail({
        email: user.email,
        name: user.name,
        verifyUrl,
      });
    } catch (mailErr) {
      emailSent = false;
      console.error("Verification email failed:", mailErr.message);
    }

    res.status(201).json({
      success: true,
      requiresVerification: true,
      emailSent,
      email: user.email,
      message: emailSent
        ? "Account created! Please check your email to verify your account before signing in."
        : "Account created, but we could not send the verification email right now. Please click Resend Verification Email.",
      user: serializeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/verify-email/:token
export const verifyEmail = async (req, res, next) => {
  try {
    const hashedToken = crypto
      .createHash("sha256")
      .update(req.params.token)
      .digest("hex");

    const user = await User.findOne({
      emailVerifyToken: hashedToken,
      emailVerifyExpire: { $gt: Date.now() },
    });

    if (!user) {
      return next(new ApiError(400, "Invalid or expired verification link"));
    }

    user.isVerified = true;
    user.emailVerifyToken = undefined;
    user.emailVerifyExpire = undefined;
    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      message: "Email verified successfully! You can now log in.",
      token: signToken(user._id),
      user: serializeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/resend-verification
export const resendVerification = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return next(new ApiError(400, "Please provide your email address"));
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return next(new ApiError(404, "No account found with that email address"));
    }

    if (user.isVerified !== false) {
      return next(new ApiError(400, "This email is already verified. Please log in."));
    }

    const verifyToken = crypto.randomBytes(32).toString("hex");
    user.emailVerifyToken = crypto
      .createHash("sha256")
      .update(verifyToken)
      .digest("hex");
    user.emailVerifyExpire = Date.now() + 24 * 60 * 60 * 1000;
    await user.save({ validateBeforeSave: false });

    const verifyUrl = `${process.env.CLIENT_URL || "http://localhost:5173"}/verify-email/${verifyToken}`;

    await sendVerificationEmail({
      email: user.email,
      name: user.name,
      verifyUrl,
    });

    res.status(200).json({
      success: true,
      message: "Verification email resent. Please check your inbox.",
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/login
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(new ApiError(400, "Please provide email and password"));
    }

    const normalizedEmail = email.toLowerCase().trim();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return next(new ApiError(400, "Please enter a valid email address"));
    }

    const user = await User.findOne({ email: normalizedEmail }).select("+password");
    if (!user || !(await user.comparePassword(password))) {
      return next(new ApiError(401, "Invalid email or password"));
    }

    if (user.isVerified === false) {
      return res.status(403).json({
        success: false,
        code: "EMAIL_NOT_VERIFIED",
        email: user.email,
        message: "Please verify your email address before signing in.",
      });
    }

    const token = signToken(user._id);

    res.status(200).json({
      success: true,
      token,
      user: serializeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/me
export const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: serializeUser(req.user),
  });
};

// PATCH /api/auth/profile
export const updateProfile = async (req, res, next) => {
  try {
    const { name, dob, gender, specialization } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return next(new ApiError(404, "User not found"));
    }

    if (name !== undefined) {
      const nameLabel = user.role === "doctor" ? "Doctor name" : "Patient name";
      const nameCheck = validatePersonName(name, nameLabel);
      if (!nameCheck.valid) {
        return next(new ApiError(400, nameCheck.message));
      }
      user.name = nameCheck.value;
    }

    if (dob !== undefined) {
      if (dob === "" || dob === null) {
        user.dob = undefined;
      } else {
        const dobCheck = parseAndValidateDob(dob);
        if (!dobCheck.valid) {
          return next(new ApiError(400, dobCheck.message));
        }
        user.dob = dobCheck.value;
        user.age = computeAge(dobCheck.value);
      }
    }

    if (gender !== undefined && ["male", "female", "other"].includes(gender)) {
      user.gender = gender;
    }

    if (user.role === "doctor" && specialization !== undefined) {
      user.specialization = String(specialization).trim();
    }

    await user.save();

    res.status(200).json({
      success: true,
      user: serializeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/auth/profile
export const deleteMyAccount = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId);
    if (!user) {
      return next(new ApiError(404, "User not found"));
    }

    await Promise.all([
      ReportChunk.deleteMany({ patientId: userId }),
      Report.deleteMany({ patientId: userId }),
      Appointment.deleteMany({
        $or: [{ patientId: userId }, { doctorId: userId }, { createdBy: userId }],
      }),
    ]);

    await User.findByIdAndDelete(userId);

    res.status(200).json({
      success: true,
      message: "Account deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/doctors (Helper endpoint for patients booking appointments)
export const getDoctorsList = async (req, res, next) => {
  try {
    const doctors = await User.find({ role: "doctor" }).select("name email specialization");
    res.status(200).json({
      success: true,
      doctors,
    });
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) throw new ApiError(400, "Please provide your email address");

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) throw new ApiError(404, "No account found with that email address");

    const resetToken = crypto.randomBytes(32).toString("hex");
    user.resetPasswordToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");
    user.resetPasswordExpire = Date.now() + 15 * 60 * 1000;
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.CLIENT_URL || "http://localhost:5173"}/reset-password/${resetToken}`;

    try {
      await sendPasswordResetEmail({
        email: user.email,
        name: user.name,
        resetUrl,
      });

      res.status(200).json({
        success: true,
        message: "Password reset link has been sent to your email",
      });
    } catch (err) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
      throw new ApiError(500, `Email could not be sent: ${err.message}`);
    }
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) {
      throw new ApiError(400, "Password must be at least 6 characters");
    }

    const hashedToken = crypto
      .createHash("sha256")
      .update(req.params.token)
      .digest("hex");

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) throw new ApiError(400, "Invalid or expired reset link");

    user.password = password;
    user.isVerified = true; // Confirm email ownership since they clicked the email link
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password updated successfully. Please log in.",
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete logged-in user's account
// @route   DELETE /api/auth/delete-account
// @access  Private
// @desc    Delete logged-in user's account
// @route   DELETE /api/auth/delete-account
// @access  Private
export const deleteAccount = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select("+password");

    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    // Optional: verify password if provided in request body
    const { password } = req.body || {};
    if (password) {
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        res.status(401);
        throw new Error("Incorrect password");
      }
    }

    await user.deleteOne();

    res.status(200).json({
      success: true,
      message: "Account deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};