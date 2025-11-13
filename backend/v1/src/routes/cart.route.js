import express from "express";
import { addToCart } from "../controllers/cart.controllers.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = express.Router();
router.post("/add", verifyJWT, addToCart);

export const cartRoutes = router;