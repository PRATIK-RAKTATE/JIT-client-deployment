import { Router } from "express";
import { verifyJWT, authorizeRoles } from "../middlewares/auth.middleware.js";
import {
  getOverview,
  getStockHealth,
  getReorderAlerts,
  getTopItemsByValue,
  getOrdersSummary,
} from "../controllers/analysis.controllers.js";

export const analysisRoutes = Router();

// All analysis endpoints require authentication; staff only
analysisRoutes.use(verifyJWT, authorizeRoles("staff"));

analysisRoutes.get("/overview", getOverview);
analysisRoutes.get("/stock-health", getStockHealth);
analysisRoutes.get("/reorder-alerts", getReorderAlerts);
analysisRoutes.get("/top-items", getTopItemsByValue);
analysisRoutes.get("/orders-summary", getOrdersSummary);
