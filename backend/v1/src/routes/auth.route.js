import express from "express";
import { register, login, refreshTokens, logout, check, changePassword } from "../controllers/auth.controllers.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { refreshTokenMiddleware } from "../middlewares/refreshToken.middleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);

// protected check: verify access token, if expired try refresh
router.get("/check", refreshTokenMiddleware, verifyJWT, check);

// explicit refresh endpoint (optional)
router.post("/refresh", refreshTokens);

// logout - ensure token check & refresh rotation
router.post("/logout",refreshTokenMiddleware, logout);

// change password
router.put("/change-password", verifyJWT ,refreshTokenMiddleware, changePassword);

export default router;
