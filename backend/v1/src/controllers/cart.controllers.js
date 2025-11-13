import Trolly from "../models/trolly.model.js";
import { Item } from "../models/item.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";

// ➕ Add Item to Cart
export const addToCart = asyncHandler(async (req, res) => {
  const customerId = req.user._id;
  const { itemId, quantity } = req.body;

  if (!itemId || !quantity)
    throw new ApiError(400, "itemId & quantity required");

  const item = await Item.findById(itemId);
  if (!item) throw new ApiError(404, "Item not found");

  let cart = await Trolly.findOne({ customerId });
  if (!cart)
    cart = await Trolly.create({ customerId, items: [], totalAmount: 0 });

  const existingIndex = cart.items.findIndex(
    (i) => i.itemId.toString() === itemId
  );
  if (existingIndex > -1) {
    cart.items[existingIndex].quantity += quantity;
    cart.items[existingIndex].total =
      cart.items[existingIndex].quantity * item.price;
  } else {
    cart.items.push({
      itemId,
      name: item.name,
      price: item.price,
      quantity,
      total: item.price * quantity,
    });
  }

  cart.totalAmount = cart.items.reduce((acc, i) => acc + i.total, 0);
  await cart.save();

  res.json({ message: "Item added to cart", cart });
});

// 👁️ View Cart
export const viewCart = asyncHandler(async (req, res) => {
  const customerId = req.user._id;
  const cart = await Trolly.findOne({ customerId }).populate("items.itemId");

  if (!cart || cart.items.length === 0)
    throw new ApiError(404, "Your cart is empty");

  res.json({
    message: "Cart fetched successfully",
    cart,
  });
});

// ❌ Remove Item from Cart
export const removeFromCart = asyncHandler(async (req, res) => {
  const customerId = req.user._id;
  const { itemId } = req.body;

  if (!itemId) throw new ApiError(400, "itemId required");

  const cart = await Trolly.findOne({ customerId });
  if (!cart) throw new ApiError(404, "Cart not found");

  const index = cart.items.findIndex((i) => i.itemId.toString() === itemId);
  if (index === -1) throw new ApiError(404, "Item not found in cart");

  cart.items.splice(index, 1);
  cart.totalAmount = cart.items.reduce((acc, i) => acc + i.total, 0);
  await cart.save();

  res.json({ message: "Item removed successfully", cart });
});
