import express from "express";
import { placeOrder } from "../controllers/order.controllers.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = express.Router();
router.post("/", verifyJWT, placeOrder);


export const orderRoutes = router;



