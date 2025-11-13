import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Item } from "../models/item.model.js";

// Staff can create new items
export const createItem = asyncHandler(async (req, res) => {
  if (req.user.role !== "staff") {
    throw new ApiError(403, "Only staff can create items");
  }

  const { name, description, price, quantity } = req.body;
  if (!name || price == null || quantity == null) {
    throw new ApiError(400, "Name, price, and quantity are required");
  }

  const item = await Item.create({
    name,
    description,
    price,
    quantity,
    createdBy: req.user._id,
  });

  return res.status(201).json(new ApiResponse(201, item, "Item created"));
});

// Staff can update item
export const updateItem = asyncHandler(async (req, res) => {
  if (req.user.role !== "staff") {
    throw new ApiError(403, "Only staff can update items");
  }

  const { id } = req.params;
  const item = await Item.findById(id);
  if (!item) throw new ApiError(404, "Item not found");

  Object.assign(item, req.body);
  await item.save();

  return res.json(new ApiResponse(200, item, "Item updated"));
});

// Staff can delete item
export const deleteItem = asyncHandler(async (req, res) => {
  if (req.user.role !== "staff") {
    throw new ApiError(403, "Only staff can delete items");
  }

  const { id } = req.params;
  const item = await Item.findByIdAndDelete(id);
  if (!item) throw new ApiError(404, "Item not found");

  return res.json(new ApiResponse(200, {}, "Item deleted"));
});

// All users (staff & customers) can view items
export const getItems = asyncHandler(async (req, res) => {
  const items = await Item.find().populate("createdBy", "name email role");
  return res.json(new ApiResponse(200, items, "Items fetched"));
});

export const getItemById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const item = await Item.findById(id).populate("createdBy", "name email role");
  if (!item) throw new ApiError(404, "Item not found");
  return res.json(new ApiResponse(200, item, "Item fetched"));
});
