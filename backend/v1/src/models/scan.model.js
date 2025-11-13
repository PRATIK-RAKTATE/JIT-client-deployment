import mongoose from "mongoose";

const scanSchema = new mongoose.Schema(
  {
    itemId: { type: String, required: true },
    price: { type: Number, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const Scan = mongoose.model("Scan", scanSchema);
export default Scan;
