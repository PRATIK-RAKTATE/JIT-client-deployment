import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  items: [
    {
      itemId: { type: mongoose.Schema.Types.ObjectId, ref: "Item" },
      name: String,
      price: Number,
      quantity: Number,
      total: Number
    }
  ],
  totalAmount: { type: Number, required: true },
  paymentMethod: { type: String, required: true, enum: ["Cash", "Online"] },
  status: { type: String, enum: ["completed"], default: "completed" } // directly completed
}, { timestamps: true });

export default mongoose.model("Order", orderSchema);
