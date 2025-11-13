import Order from "../models/order.model.js";
import Trolly from "../models/trolly.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";

export const placeOrder = asyncHandler(async (req, res) => {
  const customerId = req.user._id;
  const { paymentMethod } = req.body;

  if (!["Cash", "Online"].includes(paymentMethod))
    throw new ApiError(400, "paymentMethod must be Cash or Online");

  const cart = await Trolly.findOne({ customerId });
  if (!cart || cart.items.length === 0)
    throw new ApiError(400, "Cart is empty");

  const order = await Order.create({
    customerId,
    items: cart.items,
    totalAmount: cart.totalAmount,
    paymentMethod,
    status: "completed", // Directly completed since payment done
  });

  cart.items = [];
  cart.totalAmount = 0;
  await cart.save();

  res.json({ message: "Order completed successfully", order });
});

// 👁️ View All Orders
export const viewOrders = asyncHandler(async (req, res) => {
  const customerId = req.user._id;
  const orders = await Order.find({ customerId }).populate("items.itemId");

  if (!orders.length) throw new ApiError(404, "No orders found");

  res.json({
    message: "Orders fetched successfully",
    orders,
  });
});
