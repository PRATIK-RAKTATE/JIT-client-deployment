import React, { useRef, useState, useEffect } from "react";
import { BrowserMultiFormatReader, Result } from "@zxing/browser";
import axios from "axios";

const QRScanner: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [scannedData, setScannedData] = useState<string>("");
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [totalPrice, setTotalPrice] = useState<number>(0);
  const readerRef = useRef<BrowserMultiFormatReader | null>(null);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    const startScanning = async () => {
      try {
        setError("");
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setIsScanning(true);
        const reader = new BrowserMultiFormatReader();
        readerRef.current = reader;

        const scan = async () => {
          if (!videoRef.current || !isScanning) return;

          try {
            const result: Result | undefined =
              await reader.decodeOnceFromVideoDevice(undefined, videoRef.current);

            if (result) {
              const rawText = result.getText();
              console.log("📸 Raw QR:", rawText);

              const parsed = parseQrData(rawText);
              console.log("✅ Parsed:", parsed);

              setScannedData(JSON.stringify(parsed, null, 2));
              setTotalPrice((prev) => prev + parsed.price);
              stopCamera();
              setIsScanning(false);

              await sendDataToBackend(parsed);
            }
          } catch {
            // Continue scanning silently
          }

          animationRef.current = requestAnimationFrame(scan);
        };

        animationRef.current = requestAnimationFrame(scan);
      } catch (err: any) {
        console.error("Camera access error:", err);
        setError("Unable to access camera. Please allow permissions and try again.");
        setIsScanning(false);
      }
    };

    const stopCamera = () => {
      if (videoRef.current?.srcObject) {
        (videoRef.current.srcObject as MediaStream)
          .getTracks()
          .forEach((track) => track.stop());
        videoRef.current.srcObject = null;
      }
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };

    startScanning();

    return () => {
      stopCamera();
      readerRef.current?.reset();
    };
  }, [isScanning]);

  // ✅ Parse QR content safely
  const parseQrData = (raw: string): { itemId: string; price: number } => {
    try {
      const cleaned = raw.trim().replace(/'/g, '"');
      return JSON.parse(cleaned);
    } catch {
      const match = raw.match(/itemId\s*[:=]\s*(\w+).*price\s*[:=]\s*(\d+)/i);
      if (match) return { itemId: match[1], price: Number(match[2]) };
      throw new Error("Invalid QR code format");
    }
  };

  // ✅ Send parsed data to backend in correct structure
// ✅ Send parsed data directly as { itemId, price }
const sendDataToBackend = async (rawData: any) => {
  try {
    let parsedData;

    // Clean and safely parse
    if (typeof rawData === "string") {
      const cleaned = rawData
        .replace(/(\r\n|\n|\r)/gm, "")
        .replace(/'/g, '"')
        .trim();

      parsedData = JSON.parse(cleaned);
    } else {
      parsedData = rawData;
    }

    // ✅ Send directly, not wrapped in { scans: [...] }
    const response = await axios.post("http://localhost:3000/api/scans", parsedData, {
      headers: { "Content-Type": "application/json" },
    });

    console.log("✅ Sent to backend:", response.data);
  } catch (error: any) {
    console.error("❌ Failed to send data:", error);
    setError("Failed to send scan data to backend.");
  }
};


  const restartScanning = () => {
    setScannedData("");
    setError("");
    setIsScanning(true);
  };

  return (
    <div style={{ textAlign: "center", marginTop: "20px" }}>
      {!isScanning ? (
        <>
          <p>
            <strong>Scan Result:</strong>{" "}
            {scannedData ? <pre>{scannedData}</pre> : "No QR scanned yet"}
          </p>

          {totalPrice > 0 && (
            <p>
              <strong>Total Price:</strong> ₹{totalPrice}
            </p>
          )}

          {error && <p style={{ color: "red" }}>{error}</p>}

          <button
            onClick={restartScanning}
            style={{
              padding: "10px 20px",
              fontSize: "16px",
              backgroundColor: "#007bff",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
            }}
          >
            Restart Scanning
          </button>
        </>
      ) : (
        <>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            style={{
              maxWidth: "100%",
              height: "auto",
              border: "2px solid #000",
              borderRadius: "10px",
            }}
          />
          <p>Align QR code with camera view...</p>
        </>
      )}
    </div>
  );
};

export default QRScanner;
