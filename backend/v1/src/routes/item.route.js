import express from "express";
import {
  createItem,
  updateItem,
  deleteItem,
  getItems,
  getItemById,
  generateItemQR,
  generateBatchQR,
} from "../controllers/item.controllers.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = express.Router();

// QR routes — specific paths before parameterised ones
router.post("/qr/batch", verifyJWT, generateBatchQR);
router.get("/:id/qr", verifyJWT, generateItemQR);

// CRUD
router.get("/", verifyJWT, getItems);
router.get("/:id", verifyJWT, getItemById);
router.post("/", verifyJWT, createItem);
router.put("/:id", verifyJWT, updateItem);
router.delete("/:id", verifyJWT, deleteItem);

export const itemRoutes = router;
