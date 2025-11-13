import Scan from "../models/scan.model.js";

export const createScan = async (req, res) => {
  try {
    const { itemId, price } = req.body;

    if (!itemId || price == null) {
      return res.status(400).json({ error: "Missing itemId or price" });
    }

    const scan = await Scan.create({ itemId, price });
    const total = await Scan.aggregate([
      { $group: { _id: null, totalPrice: { $sum: "$price" } } },
    ]);

    res.status(201).json({
      message: "Scan saved successfully",
      data: scan,
      totalPrice: total[0]?.totalPrice || price,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to save scan" });
  }
};

export const getAllScans = async (req, res) => {
  const scans = await Scan.find().sort({ createdAt: -1 });
  res.json(scans);
};
