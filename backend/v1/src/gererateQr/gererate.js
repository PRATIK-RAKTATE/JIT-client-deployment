// generateQR.js
import QRCode from "qrcode";
import fs from "fs";

// ✅ This is the object you want to embed in your QR code
const qrData = {
  itemId: "001",
  price: 20,
};

// ✅ Convert to valid JSON string
const jsonData = JSON.stringify(qrData);

// ✅ Output file path
const outputPath = "./item-001.png";

// ✅ Generate QR code image
QRCode.toFile(outputPath, jsonData, {
  color: {
    dark: "#000000", // QR code color
    light: "#FFFFFF", // background color
  },
  width: 300, // pixel size
}, (err) => {
  if (err) {
    console.error("❌ Error generating QR code:", err);
  } else {
    console.log("✅ QR code generated successfully!");
    console.log(`📂 Saved at: ${outputPath}`);
    console.log("📦 Encoded Data:", jsonData);
  }
});
