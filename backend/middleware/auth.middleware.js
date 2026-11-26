import jwt from "jsonwebtoken";
import User from "../models/User.model.js";
import { ApiError } from "../utils/ApiError.js";

// Verify JWT token and attach user to req.user
export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next(new ApiError(401, "Not authorized, token missing"));
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return next(new ApiError(401, "User belonging to this token no longer exists"));
    }

    req.user = user;
    next();
  } catch (error) {
    next(new ApiError(401, "Not authorized, invalid or expired token"));
  }
};

// Restrict access to specific roles (e.g., authorizeRoles("patient"))
export const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(
        new ApiError(403, `Access denied: role '${req.user.role}' is not permitted`)
      );
    }
    next();
  };
};