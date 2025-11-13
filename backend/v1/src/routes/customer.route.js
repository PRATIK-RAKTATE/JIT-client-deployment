import express from "express";
import {
  getAvailableItems,
  addToTrolly,
  getTrolly,
  removeFromTrolly,
  checkout,
  getMyOrders,
  updateProfile,
} from "../controllers/customer.controllers.js";

import { authMiddleware } from "../middlewares/auth.middleware.js";

const router = express.Router();

// All customer routes need authentication
router.use(authMiddleware);

// Items
router.get("/items", getAvailableItems);

// Trolly
router.post("/trolly/add", addToTrolly);
router.get("/trolly", getTrolly);
router.delete("/trolly/:itemId", removeFromTrolly);

// Checkout
router.post("/trolly/checkout", checkout);

// Orders
router.get("/orders", getMyOrders);

// Profile
router.put("/profile", updateProfile);

export const customerRoute = router;
