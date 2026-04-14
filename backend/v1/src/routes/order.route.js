import express from "express";
import { placeOrder, placeScannerOrder } from "../controllers/order.controllers.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = express.Router();

// Scanner session billing — items sent directly in body (no trolly)
router.post("/scanner", verifyJWT, placeScannerOrder);

// Trolly-based checkout
router.post("/", verifyJWT, placeOrder);

export const orderRoutes = router;
