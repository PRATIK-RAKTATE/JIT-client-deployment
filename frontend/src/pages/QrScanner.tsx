import React, { useRef, useState, useEffect } from "react";
import { BrowserMultiFormatReader, Result } from "@zxing/browser";
import axios from "axios";

const QRScanner: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [scannedData, setScannedData] = useState<{ itemId: string; price: number } | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [totalPrice, setTotalPrice] = useState<number>(0);
  const readerRef = useRef<BrowserMultiFormatReader | null>(null);
  const animationRef = useRef<number | null>(null);

  const startCamera = async () => {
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
      startScanning();
    } catch (err: any) {
      console.error("Camera error:", err);
      setError("Unable to access camera. Please allow camera permission.");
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

  const startScanning = () => {
    const reader = new BrowserMultiFormatReader();
    readerRef.current = reader;

    const scan = async () => {
      if (!videoRef.current) return;

      try {
        const result: Result | undefined =
          await reader.decodeOnceFromVideoDevice(undefined, videoRef.current);

        if (result) {
          const rawText = result.getText();
          console.log("📸 Raw QR:", rawText);

          const parsed = parseQrData(rawText);
          console.log("✅ Parsed:", parsed);

          setScannedData(parsed);
          stopCamera();
          setIsScanning(false);
        }
      } catch {
        // ignore if not found
      }

      animationRef.current = requestAnimationFrame(scan);
    };

    animationRef.current = requestAnimationFrame(scan);
  };

  const parseQrData = (rawText: string): { itemId: string; price: number } => {
    try {
      return JSON.parse(rawText);
    } catch {
      const match = rawText.match(/itemId\s*:\s*(\w+).*price\s*:\s*(\d+)/i);
      if (match) return { itemId: match[1], price: Number(match[2]) };
      throw new Error("Invalid QR format");
    }
  };

  const sendDataToBackend = async () => {
    if (!scannedData) return;

    try {
      const response = await axios.post("http://localhost:3000/api/scans", scannedData, {
        headers: { "Content-Type": "application/json" },
      });
      console.log("✅ Sent to backend:", response.data);

      // update total
      setTotalPrice((prev) => prev + scannedData.price);

      alert("✅ Data sent successfully!");
      setScannedData(null);
      setError("");
    } catch (error: any) {
      console.error("❌ Send error:", error);
      setError("Failed to send data to backend.");
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
      readerRef.current?.reset();
    };
  }, []);

  return (
    <div style={{ textAlign: "center", marginTop: "20px" }}>
      <h2>QR Code Scanner</h2>

      {!isScanning && !scannedData && (
        <button
          onClick={startCamera}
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
          Start Scanning
        </button>
      )}

      {isScanning && (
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
              marginTop: "10px",
            }}
          />
          <p>Align QR code within the frame...</p>
        </>
      )}

      {!isScanning && scannedData && (
        <>
          <div
            style={{
              backgroundColor: "#f9f9f9",
              borderRadius: "10px",
              padding: "15px",
              margin: "20px auto",
              width: "80%",
              textAlign: "left",
              boxShadow: "0 0 8px rgba(0,0,0,0.1)",
            }}
          >
            <h4>Scanned Data:</h4>
            <pre>{JSON.stringify(scannedData, null, 2)}</pre>
          </div>

          <div>
            <button
              onClick={sendDataToBackend}
              style={{
                padding: "10px 20px",
                fontSize: "16px",
                backgroundColor: "#28a745",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                marginRight: "10px",
              }}
            >
              Send to Backend
            </button>

            <button
              onClick={startCamera}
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
              Scan Again
            </button>
          </div>

          {totalPrice > 0 && <p><strong>Total Price:</strong> ₹{totalPrice}</p>}
          {error && <p style={{ color: "red" }}>{error}</p>}
        </>
      )}
    </div>
  );
};

export default QRScanner;
