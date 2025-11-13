import mongoose from "mongoose";

const trollySchema = new mongoose.Schema({
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  items: [
    {
      itemId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Item",
        required: true,
      },
      name: String,
      price: Number,
      quantity: {
        type: Number,
        required: true,
        min: 1,
      },
      total: Number,
    },
  ],
  totalAmount: {
    type: Number,
    default: 0,
  },
});

export default mongoose.model("Trolly", trollySchema);
