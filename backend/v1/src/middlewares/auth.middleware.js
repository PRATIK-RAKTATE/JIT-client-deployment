import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import jwt from "jsonwebtoken";
import { findUser } from "../utils/FindUser.js";
import User from "../models/user.model.js";

/**
 * Verify JWT from cookie or header
 */
export const verifyJWT = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.accessToken || req.headers.authorization?.split(" ")[1];
  if (!token) throw new ApiError(401, "Unauthorized: No token");

  try {
    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) throw new ApiError(401, "Unauthorized: User not found");

    req.user = user; // ✅ attach user for controllers
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") throw new ApiError(401, "Access token expired");
    throw new ApiError(401, "Invalid token");
  }
});

/**
 * Basic auth middleware (no role check)
 */
export const authMiddleware = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    const userId = decoded.id; // only id, not _id

    if (!userId) return res.status(401).json({ message: "Invalid token" });

    req.user = await User.findById(userId).select("-password");
    if (!req.user) return res.status(401).json({ message: "Unauthorized" });

    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

/**
 * Role-based access
 */
export const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user?.role) {
      return res.status(403).json({ message: "Forbidden: No role found" });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Forbidden: Access denied" });
    }
    next();
  };
};
