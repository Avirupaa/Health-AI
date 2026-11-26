import jwt from "jsonwebtoken";
import User from "../models/User.model.js";
import { ApiError } from "../utils/ApiError.js";

const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

// POST /api/auth/register
export const register = async (req, res, next) => {
  try {
    const { name, email, password, role, specialization, age, gender } = req.body;

    if (!name || !email || !password) {
      return next(new ApiError(400, "Name, email, and password are required"));
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(new ApiError(400, "An account with this email already exists"));
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || "patient",
      specialization: role === "doctor" ? specialization : "",
      age,
      gender,
    });

    const token = signToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        specialization: user.specialization,
      },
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

    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await user.comparePassword(password))) {
      return next(new ApiError(401, "Invalid email or password"));
    }

    const token = signToken(user._id);

    res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        specialization: user.specialization,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/me
export const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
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