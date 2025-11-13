// src/utils/FindUser.js
import { User } from "../models/user.model.js";

/**
 * Returns a user object excluding password & refreshToken.
 * Returns null if not found.
 */
export const findUser = async (id) => {
  if (!id) return null;
  const user = await User.findById(id).select("-password -refreshToken").lean();
  return user || null;
};
