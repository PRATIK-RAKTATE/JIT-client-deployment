import React, { useState } from "react";
import { QrReader } from "react-web-qr-reader";
import DecodeQr from "./DecodeQr";

const ScanQr: React.FC = () => {
  const [data, setData] = useState<string>("");
  const [error, setError] = useState<string>("");

  const handleScan = (result: any) => {
    if (result?.text) {
      setData(result.text);
    }
  };

  const handleError = (err: any) => {
    console.error(err);
    setError("Unable to access camera. Please allow camera permissions.");
  };

  return (
    <div className="flex flex-col items-center p-6">
      <h2 className="text-2xl font-semibold mb-4 text-gray-800">
        QR Code Scanner
      </h2>

      <div className="w-72 h-72 border-2 border-gray-400 rounded-lg overflow-hidden">
        <QrReader
          constraints={{ facingMode: "environment" }}
          onResult={(result, error) => {
            if (!!result) handleScan(result);
            if (!!error) handleError(error);
          }}
          videoStyle={{ width: "100%", height: "100%" }}
        />
      </div>

      {error && <p className="text-red-600 mt-3">{error}</p>}

      {data && (
        <div className="w-full mt-6">
          <DecodeQr rawData={data} />
        </div>
      )}
    </div>
  );
};

export default ScanQr;
