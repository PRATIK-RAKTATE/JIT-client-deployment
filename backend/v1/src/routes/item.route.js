import express from "express";
import {
  createItem,
  updateItem,
  deleteItem,
  getItems,
  getItemById,
} from "../controllers/item.controllers.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = express.Router();

// Public (all logged-in users)
router.get("/", verifyJWT, getItems);
router.get("/:id", verifyJWT, getItemById);

// Staff only (protected)
router.post("/", verifyJWT, createItem);
router.put("/:id", verifyJWT, updateItem);
router.delete("/:id", verifyJWT, deleteItem);


export const itemRoutes = router;