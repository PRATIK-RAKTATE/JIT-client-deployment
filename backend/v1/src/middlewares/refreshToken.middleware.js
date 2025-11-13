import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";

export const refreshTokenMiddleware = asyncHandler(async (req, res, next) => {
  // Only run if access token expired
  if (!req.isAccessTokenExpired) return next();

  const refreshToken =
    req.cookies?.refreshToken ||
    req.header("x-refresh-token") ||
    req.body?.refreshToken;

  if (!refreshToken)
    throw new ApiError(401, "Refresh token missing. Please login again.");

  try {
    const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
    const userId = decoded?.id;
    if (!userId) throw new ApiError(401, "Invalid refresh token payload");

    const user = await User.findById(userId);
    if (!user) throw new ApiError(401, "User not found");

    if (!user.refreshToken || user.refreshToken !== refreshToken) {
      user.refreshToken = null;
      await user.save();
      throw new ApiError(
        401,
        "Refresh token invalid or reused. Please login again."
      );
    }

    // Rotate tokens
    const newAccessToken = user.generateAccessToken();
    const newRefreshToken = user.generateRefreshToken();
    user.refreshToken = newRefreshToken;
    await user.save();

    // Attach new access token for controller usage
    req.user = { _id: user._id, name: user.name, email: user.email, role: user.role };
    req.newAccessToken = newAccessToken;

    // Optional: set cookies if you want
    res.cookie("accessToken", newAccessToken, {
      httpOnly: true,
      sameSite: "Strict",
      maxAge: 1000 * 60 * (parseInt(process.env.ACCESS_TOKEN_COOKIE_MIN || "15")),
    });
    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      sameSite: "Strict",
      maxAge:
        1000 * 60 * 60 * 24 * (parseInt(process.env.REFRESH_TOKEN_COOKIE_DAYS || "7")),
    });

    next();
  } catch (err) {
    throw new ApiError(401, "Invalid or expired refresh token. Please login again.");
  }
});
