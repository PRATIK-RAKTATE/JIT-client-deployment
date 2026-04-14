import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Item } from "../models/item.model.js";
import Order from "../models/order.model.js";

// Stock status thresholds (derived — Item model has no status field)
const getStockStatus = (qty) => {
  if (qty === 0) return "Out of Stock";
  if (qty <= 5) return "Critical";
  if (qty <= 15) return "Low Stock";
  return "In Stock";
};

// GET /api/analysis/overview
export const getOverview = asyncHandler(async (req, res) => {
  const items = await Item.find();

  if (!items.length) {
    return res.json(
      new ApiResponse(200, {
        totalItems: 0,
        totalStockValue: 0,
        totalCategories: 0,
        criticalCount: 0,
        lowStockCount: 0,
        inStockCount: 0,
        outOfStockCount: 0,
      }, "Overview fetched")
    );
  }

  const totalItems = items.length;
  const totalStockValue = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const statusCounts = { "In Stock": 0, "Low Stock": 0, Critical: 0, "Out of Stock": 0 };
  items.forEach((i) => statusCounts[getStockStatus(i.quantity)]++);

  return res.json(
    new ApiResponse(200, {
      totalItems,
      totalStockValue: +totalStockValue.toFixed(2),
      criticalCount: statusCounts["Critical"],
      lowStockCount: statusCounts["Low Stock"],
      inStockCount: statusCounts["In Stock"],
      outOfStockCount: statusCounts["Out of Stock"],
    }, "Overview fetched")
  );
});

// GET /api/analysis/stock-health
export const getStockHealth = asyncHandler(async (req, res) => {
  const items = await Item.find();

  const counts = { "In Stock": 0, "Low Stock": 0, Critical: 0, "Out of Stock": 0 };
  items.forEach((i) => counts[getStockStatus(i.quantity)]++);

  const data = Object.entries(counts).map(([status, count]) => ({ status, count }));

  return res.json(new ApiResponse(200, data, "Stock health fetched"));
});

// GET /api/analysis/reorder-alerts  (quantity <= 15, sorted by qty asc)
export const getReorderAlerts = asyncHandler(async (req, res) => {
  const items = await Item.find({ quantity: { $lte: 15 } })
    .sort({ quantity: 1 })
    .populate("createdBy", "name");

  const alerts = items.map((i) => ({
    id: i._id,
    name: i.name,
    quantity: i.quantity,
    price: i.price,
    status: getStockStatus(i.quantity),
    stockValue: +(i.price * i.quantity).toFixed(2),
  }));

  return res.json(new ApiResponse(200, alerts, "Reorder alerts fetched"));
});

// GET /api/analysis/top-items?limit=10  (by stock value: price * quantity)
export const getTopItemsByValue = asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 10, 50);
  const items = await Item.find();

  const sorted = items
    .map((i) => ({
      id: i._id,
      name: i.name,
      quantity: i.quantity,
      price: i.price,
      stockValue: +(i.price * i.quantity).toFixed(2),
      status: getStockStatus(i.quantity),
    }))
    .sort((a, b) => b.stockValue - a.stockValue)
    .slice(0, limit);

  return res.json(new ApiResponse(200, sorted, "Top items fetched"));
});

// GET /api/analysis/orders-summary  (revenue, order count, top-selling items)
export const getOrdersSummary = asyncHandler(async (req, res) => {
  const orders = await Order.find();

  if (!orders.length) {
    return res.json(
      new ApiResponse(200, {
        totalOrders: 0,
        totalRevenue: 0,
        cashOrders: 0,
        onlineOrders: 0,
        topItems: [],
      }, "Orders summary fetched")
    );
  }

  const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);
  const cashOrders = orders.filter((o) => o.paymentMethod === "Cash").length;
  const onlineOrders = orders.filter((o) => o.paymentMethod === "Online").length;

  // Aggregate item sales across all orders
  const itemSales = {};
  orders.forEach((order) => {
    order.items.forEach((li) => {
      const key = li.name;
      if (!itemSales[key]) itemSales[key] = { name: li.name, unitsSold: 0, revenue: 0 };
      itemSales[key].unitsSold += li.quantity;
      itemSales[key].revenue += li.total ?? li.price * li.quantity;
    });
  });

  const topItems = Object.values(itemSales)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10)
    .map((i) => ({ ...i, revenue: +i.revenue.toFixed(2) }));

  return res.json(
    new ApiResponse(200, {
      totalOrders: orders.length,
      totalRevenue: +totalRevenue.toFixed(2),
      cashOrders,
      onlineOrders,
      topItems,
    }, "Orders summary fetched")
  );
});
