import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { User } from "../models/user.model.js";
import jwt from "jsonwebtoken";

/**
 * REGISTER
 */
export const register = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const username = body.username;
  const email = body.email;
  const password = body.password;
  const role = body.role;

  if (!username || !email || !password) throw new ApiError(400, "username, email & password required");

  const existingUser = await User.findOne({ email });
  if (existingUser) throw new ApiError(400, "Email already registered");

  const user = await User.create({ username, email, password, role: role || "customer" });

  res.status(201).json({ success: true, user: { id: user._id, username: user.username, email: user.email, role: user.role } });
});

/**
 * LOGIN
 */
export const login = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const email = body.email;
  const password = body.password;

  if (!email || !password) throw new ApiError(400, "Email & password required");

  const user = await User.findOne({ email });
  if (!user) throw new ApiError(401, "Invalid credentials");

  const ok = await user.isPasswordCorrect(password);
  if (!ok) throw new ApiError(401, "Invalid credentials");

  const accessToken = user.generateAccessToken();
  const refreshToken = user.generateRefreshToken();

  user.refreshToken = refreshToken;
  await user.save();

  res.cookie("accessToken", accessToken, { httpOnly: true, sameSite: "Strict" });
  res.cookie("refreshToken", refreshToken, { httpOnly: true, sameSite: "Strict" });

  res.json({ message: "Login successful", user: { id: user._id, username: user.username, email: user.email, role: user.role }, accessToken, refreshToken });
});

/**
 * REFRESH TOKENS
 */
export const refreshTokens = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken || req.header("x-refresh-token");
  if (!refreshToken) throw new ApiError(401, "Refresh token missing");

  const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
  const user = await User.findById(decoded.id);
  if (!user || user.refreshToken !== refreshToken) {
    if (user) { user.refreshToken = null; await user.save(); }
    throw new ApiError(401, "Invalid refresh token");
  }

  const newAccessToken = user.generateAccessToken();
  const newRefreshToken = user.generateRefreshToken();
  user.refreshToken = newRefreshToken;
  await user.save();

  res.cookie("accessToken", newAccessToken, { httpOnly: true, sameSite: "Strict" });
  res.cookie("refreshToken", newRefreshToken, { httpOnly: true, sameSite: "Strict" });

  res.json({ accessToken: newAccessToken, refreshToken: newRefreshToken });
});

/**
 * LOGOUT
 */
export const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken || req.header("x-refresh-token");
  if (!refreshToken) throw new ApiError(400, "Refresh token missing");

  const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
  const user = await User.findById(decoded.id);
  if (!user) throw new ApiError(404, "User not found");

  user.refreshToken = null;
  await user.save();

  res.clearCookie("accessToken");
  res.clearCookie("refreshToken");

  res.json({ success: true, message: "Logged out successfully" });
});

/**
 * CHANGE PASSWORD
 */
export const changePassword = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { oldPassword, newPassword } = req.body;
  if (!oldPassword || !newPassword) throw new ApiError(400, "Old & new password required");

  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, "User not found");

  const ok = await user.isPasswordCorrect(oldPassword);
  if (!ok) throw new ApiError(400, "Old password incorrect");

  user.password = newPassword;
  user.refreshToken = null;
  await user.save();

  res.clearCookie("accessToken");
  res.clearCookie("refreshToken");

  res.json({ message: "Password changed successfully. Please login again." });
});

/**
 * CHECK SESSION
 */
export const check = asyncHandler(async (req, res) => {
  const user = req.user;
  if (!user) throw new ApiError(401, "No user attached");

  res.json({
    user: { id: user._id, username: user.username, email: user.email, role: user.role }
  });
});
