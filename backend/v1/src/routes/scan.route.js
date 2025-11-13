import express from "express";
import { createScan, getAllScans } from "../controllers/scan.controller.js";

const router = express.Router();

router.post("/", createScan);
router.get("/", getAllScans);

export default router;
