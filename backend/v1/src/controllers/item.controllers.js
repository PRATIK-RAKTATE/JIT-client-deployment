import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Item } from "../models/item.model.js";
import QRCode from "qrcode";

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

// Generate QR code for a single item
export const generateItemQR = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const item = await Item.findById(id);
  if (!item) throw new ApiError(404, "Item not found");

  const payload = JSON.stringify({
    itemId: item._id.toString(),
    name: item.name,
    price: item.price,
  });
  const qrDataUrl = await QRCode.toDataURL(payload, { width: 300 });

  return res.json(
    new ApiResponse(200, {
      qrDataUrl,
      item: { id: item._id, name: item.name, price: item.price },
    }, "QR generated")
  );
});

// Generate QR codes for multiple items (batch)
export const generateBatchQR = asyncHandler(async (req, res) => {
  const { itemIds } = req.body;
  if (!Array.isArray(itemIds) || itemIds.length === 0)
    throw new ApiError(400, "itemIds array required");
  if (itemIds.length > 50)
    throw new ApiError(400, "Maximum 50 items per batch");

  const items = await Item.find({ _id: { $in: itemIds } });

  const results = await Promise.all(
    items.map(async (item) => {
      const payload = JSON.stringify({
        itemId: item._id.toString(),
        name: item.name,
        price: item.price,
      });
      const qrDataUrl = await QRCode.toDataURL(payload, { width: 300 });
      return { itemId: item._id, name: item.name, price: item.price, qrDataUrl };
    })
  );

  return res.json(new ApiResponse(200, results, "Batch QR generated"));
});
