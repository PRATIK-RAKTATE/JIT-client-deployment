import {Item} from "../models/item.model.js";
import Trolly from "../models/trolly.model.js";
import {Invoice} from "../models/invoice.model.js";
import User from "../models/user.model.js";

// ✅ Get All Available Items
export const getAvailableItems = async (req, res) => {
  try {
    const items = await Item.find({});
    res.json(items);
  } catch (error) {
    res.status(500).json({ message: "Error fetching items", error });
  }
};

// ✅ Add Item to Trolly
export const addToTrolly = async (req, res) => {
  try {
    const { itemId, quantity } = req.body;
    const customerId = req.user.id;

    const item = await Item.findById(itemId);
    if (!item) return res.status(404).json({ message: "Item not found" });

    let trolly = await Trolly.findOne({ customerId });

    if (!trolly) {
      trolly = new Trolly({ customerId, items: [] });
    }

    const existingItem = trolly.items.find((i) => i.itemId.equals(itemId));

    if (existingItem) {
      existingItem.quantity += quantity;
      existingItem.total = existingItem.quantity * existingItem.price;
    } else {
      trolly.items.push({
        itemId: item._id,
        name: item.name,
        price: item.price,
        quantity,
        total: item.price * quantity,
      });
    }

    trolly.totalAmount = trolly.items.reduce((acc, i) => acc + i.total, 0);

    await trolly.save();
    res.json({ message: "Item added to trolly", trolly });
  } catch (error) {
    res.status(500).json({ message: "Error adding to trolly", error });
  }
};

// ✅ Get Trolly
export const getTrolly = async (req, res) => {
  try {
    const customerId = req.user.id;
    const trolly = await Trolly.findOne({ customerId });
    if (!trolly) return res.json({ items: [], totalAmount: 0 });
    res.json(trolly);
  } catch (error) {
    res.status(500).json({ message: "Error fetching trolly", error });
  }
};

// ✅ Remove Item from Trolly
export const removeFromTrolly = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { itemId } = req.params;

    let trolly = await Trolly.findOne({ customerId });
    if (!trolly) return res.status(404).json({ message: "Trolly not found" });

    trolly.items = trolly.items.filter((i) => !i.itemId.equals(itemId));
    trolly.totalAmount = trolly.items.reduce((acc, i) => acc + i.total, 0);

    await trolly.save();
    res.json({ message: "Item removed from trolly", trolly });
  } catch (error) {
    res.status(500).json({ message: "Error removing from trolly", error });
  }
};

// ✅ Checkout
export const checkout = async (req, res) => {
  try {
    const customerId = req.user.id;
    const trolly = await Trolly.findOne({ customerId });

    if (!trolly || trolly.items.length === 0) {
      return res.status(400).json({ message: "Trolly is empty" });
    }

    const invoice = new Invoice({
      customerId,
      items: trolly.items,
      totalAmount: trolly.totalAmount,
      status: "Paid",
      createdAt: new Date(),
    });

    await invoice.save();

    // Clear Trolly
    await Trolly.deleteOne({ customerId });

    res.json({ message: "Checkout successful", invoice });
  } catch (error) {
    res.status(500).json({ message: "Error during checkout", error });
  }
};

// ✅ Get Customer Orders
export const getMyOrders = async (req, res) => {
  try {
    const customerId = req.user.id;
    const orders = await Invoice.find({ customerId }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: "Error fetching orders", error });
  }
};

// ✅ Update Profile
export const updateProfile = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { name, email } = req.body;

    const updatedUser = await User.findByIdAndUpdate(
      customerId,
      { name, email },
      { new: true }
    );

    res.json({ message: "Profile updated", user: updatedUser });
  } catch (error) {
    res.status(500).json({ message: "Error updating profile", error });
  }
};
