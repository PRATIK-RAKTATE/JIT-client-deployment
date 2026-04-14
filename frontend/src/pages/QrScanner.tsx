import { useState, useRef, useEffect, useCallback } from "react";
import { BrowserMultiFormatReader, Result } from "@zxing/browser";
import axios from "axios";
import QRCode from "qrcode";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { QrCode, Trash2, X, Printer } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// ─── Types ───────────────────────────────────────────────────────────────────

interface SessionItem {
  itemId: string;
  name: string;
  price: number;
  quantity: number;
  lineTotal: number;
}

interface ScanSession {
  sessionId: string;
  startedAt: string;
  items: SessionItem[];
  totalAmount: number;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const SESSION_KEY = "qr_scan_session";
const GST_RATE = 0.18;
const STORE_UPI_ID = "8830438869@axl";
const STORE_NAME = "Smart Inventory";
const SCAN_COOLDOWN_MS = 2000; // prevent double-scanning same item

// ─── Helpers ─────────────────────────────────────────────────────────────────

const genSessionId = () =>
  `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

const emptySession = (): ScanSession => ({
  sessionId: genSessionId(),
  startedAt: new Date().toISOString(),
  items: [],
  totalAmount: 0,
});

const loadSession = (): ScanSession => {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : emptySession();
  } catch {
    return emptySession();
  }
};

const persistSession = (s: ScanSession) => {
  if (s.items.length > 0) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(s));
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
};

const playBeep = () => {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    osc.connect(ctx.destination);
    osc.frequency.value = 880;
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
  } catch {
    // audio not available — silently skip
  }
};

const parseQrData = (raw: string): { itemId: string; name?: string; price: number } => {
  try {
    return JSON.parse(raw.trim().replace(/'/g, '"'));
  } catch {
    const match = raw.match(/itemId\s*[:=]\s*(\w+).*price\s*[:=]\s*([\d.]+)/i);
    if (match) return { itemId: match[1], price: Number(match[2]) };
    throw new Error("Invalid QR code format");
  }
};

// ─── Component ───────────────────────────────────────────────────────────────

const QrScannerPage = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const readerRef = useRef<BrowserMultiFormatReader | null>(null);
  const lastScanRef = useRef<{ id: string; time: number } | null>(null);

  const [isScanning, setIsScanning] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [lastScannedLabel, setLastScannedLabel] = useState("");

  const [session, setSession] = useState<ScanSession>(loadSession);
  const [paymentMethod, setPaymentMethod] = useState<"Cash" | "Online">("Cash");
  const [upiQrUrl, setUpiQrUrl] = useState("");

  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptSession, setReceiptSession] = useState<ScanSession | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  const { toast } = useToast();

  // Derived totals
  const subtotal = session.items.reduce((s, i) => s + i.lineTotal, 0);
  const gst = subtotal * GST_RATE;
  const total = subtotal + gst;

  // Persist session on every change
  useEffect(() => { persistSession(session); }, [session]);

  // Generate UPI QR when method is Online and total > 0
  useEffect(() => {
    if (paymentMethod === "Online" && total > 0) {
      const link = `upi://pay?pa=${encodeURIComponent(STORE_UPI_ID)}&pn=${encodeURIComponent(STORE_NAME)}&am=${total.toFixed(2)}&cu=INR&tn=Bill-${session.sessionId}&tr=${session.sessionId}`;
      QRCode.toDataURL(link, { width: 200 })
        .then(setUpiQrUrl)
        .catch(() => {});
    } else {
      setUpiQrUrl("");
    }
  }, [paymentMethod, total, session.sessionId]);

  // ── Session mutations ──────────────────────────────────────────────────────

  const addOrIncrement = useCallback((parsed: { itemId: string; name?: string; price: number }) => {
    setSession((prev) => {
      const exists = prev.items.find((i) => i.itemId === parsed.itemId);
      const newItems: SessionItem[] = exists
        ? prev.items.map((i) =>
            i.itemId === parsed.itemId
              ? { ...i, quantity: i.quantity + 1, lineTotal: (i.quantity + 1) * i.price }
              : i
          )
        : [
            ...prev.items,
            {
              itemId: parsed.itemId,
              name: parsed.name ?? `Item ${parsed.itemId}`,
              price: parsed.price,
              quantity: 1,
              lineTotal: parsed.price,
            },
          ];
      return { ...prev, items: newItems, totalAmount: newItems.reduce((s, i) => s + i.lineTotal, 0) };
    });
  }, []);

  const removeItem = (itemId: string) => {
    setSession((prev) => {
      const newItems = prev.items.filter((i) => i.itemId !== itemId);
      return { ...prev, items: newItems, totalAmount: newItems.reduce((s, i) => s + i.lineTotal, 0) };
    });
  };

  const clearSession = () => {
    localStorage.removeItem(SESSION_KEY);
    setSession(emptySession());
    setLastScannedLabel("");
    setShowClearConfirm(false);
  };

  // ── Camera ────────────────────────────────────────────────────────────────

  const stopCamera = useCallback(() => {
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
    readerRef.current?.reset();
    setIsScanning(false);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError("");
    try {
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

      const loop = async () => {
        if (!videoRef.current) return;
        try {
          const result: Result | undefined = await reader.decodeOnceFromVideoDevice(
            undefined,
            videoRef.current
          );
          if (result) {
            const raw = result.getText();
            try {
              const parsed = parseQrData(raw);

              // Cooldown: ignore if same item scanned within SCAN_COOLDOWN_MS
              const now = Date.now();
              const last = lastScanRef.current;
              if (last && last.id === parsed.itemId && now - last.time < SCAN_COOLDOWN_MS) {
                requestAnimationFrame(loop);
                return;
              }
              lastScanRef.current = { id: parsed.itemId, time: now };

              playBeep();
              setLastScannedLabel(parsed.name ?? parsed.itemId);
              addOrIncrement(parsed);

              // Fire-and-forget scan log — errors handled silently
              axios
                .post("http://localhost:3000/api/scans", {
                  itemId: parsed.itemId,
                  price: parsed.price,
                })
                .catch(() => {});
            } catch {
              toast({
                title: "Invalid QR",
                description: "Could not read QR data.",
                variant: "destructive",
              });
            }
          }
        } catch {
          // No QR found this frame — continue
        }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    } catch {
      setCameraError("Unable to access camera. Please allow camera permission.");
      setIsScanning(false);
    }
  }, [addOrIncrement, toast]);

  useEffect(() => () => stopCamera(), [stopCamera]);

  // ── Billing ───────────────────────────────────────────────────────────────

  const handleGenerateBill = async () => {
    if (session.items.length === 0) {
      toast({ title: "No items", description: "Scan some products first.", variant: "destructive" });
      return;
    }
    setIsPlacingOrder(true);
    try {
      await axios.post(
        "http://localhost:3000/api/orders/scanner",
        { items: session.items, paymentMethod, totalAmount: total },
        { withCredentials: true }
      );
    } catch {
      // Backend may be unavailable or user not authenticated — still show receipt
    } finally {
      setIsPlacingOrder(false);
    }
    stopCamera();
    setReceiptSession({ ...session });
    setShowReceipt(true);
  };

  const handleReceiptClose = () => {
    setShowReceipt(false);
    setReceiptSession(null);
    clearSession();
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <DashboardLayout>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-foreground">QR Scanner</h1>
            <p className="text-muted-foreground">Scan products to build a session bill</p>
          </div>
          {session.items.length > 0 && (
            <Button
              variant="outline"
              onClick={() => setShowClearConfirm(true)}
              className="text-destructive border-destructive hover:bg-destructive hover:text-destructive-foreground"
            >
              <X className="w-4 h-4 mr-2" />
              Clear Session
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* ── Left: Camera ────────────────────────────────────────────── */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <QrCode className="w-5 h-5" />
                Camera
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!isScanning && (
                <Button className="w-full" onClick={startCamera}>
                  Start Scanning
                </Button>
              )}

              {/* Video feed */}
              <div className={isScanning ? "relative rounded-lg overflow-hidden bg-black" : "hidden"}>
                <video ref={videoRef} autoPlay playsInline className="w-full rounded-lg" />
                {/* Targeting overlay */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-52 h-52 border-2 border-primary rounded-xl opacity-80" />
                </div>
              </div>

              {isScanning && (
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground animate-pulse">
                    Scanning… align QR in the frame
                  </p>
                  <Button variant="outline" size="sm" onClick={stopCamera}>
                    Stop
                  </Button>
                </div>
              )}

              {cameraError && (
                <p className="text-sm text-destructive">{cameraError}</p>
              )}

              {lastScannedLabel && (
                <div className="p-3 rounded-lg border border-green-200 bg-green-50 dark:bg-green-950 dark:border-green-800">
                  <p className="text-sm text-green-700 dark:text-green-300">
                    Last scanned:{" "}
                    <span className="font-semibold">{lastScannedLabel}</span>
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* ── Right: Session bill ─────────────────────────────────────── */}
          <Card>
            <CardHeader>
              <CardTitle>
                Session Bill{" "}
                {session.items.length > 0 && (
                  <span className="text-muted-foreground text-sm font-normal">
                    ({session.items.length} item{session.items.length !== 1 ? "s" : ""})
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {session.items.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-10">
                  No items yet. Start scanning to add products.
                </p>
              ) : (
                <>
                  {/* Item list */}
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {session.items.map((item) => (
                      <div
                        key={item.itemId}
                        className="flex items-center justify-between p-2 rounded-lg border border-border"
                      >
                        <div className="flex-1 min-w-0 mr-3">
                          <p className="text-sm font-medium truncate">{item.name}</p>
                          <p className="text-xs text-muted-foreground">
                            ₹{item.price.toFixed(2)} × {item.quantity}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-sm font-semibold">
                            ₹{item.lineTotal.toFixed(2)}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                            onClick={() => removeItem(item.itemId)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Totals */}
                  <div className="border-t pt-3 space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span>₹{subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">GST (18%)</span>
                      <span>₹{gst.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-base border-t pt-2">
                      <span>Total</span>
                      <span>₹{total.toFixed(2)}</span>
                    </div>
                  </div>

                  {/* Payment method */}
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Payment Method</p>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant={paymentMethod === "Cash" ? "default" : "outline"}
                        className="flex-1"
                        onClick={() => setPaymentMethod("Cash")}
                      >
                        Cash
                      </Button>
                      <Button
                        size="sm"
                        variant={paymentMethod === "Online" ? "default" : "outline"}
                        className="flex-1"
                        onClick={() => setPaymentMethod("Online")}
                      >
                        Online / UPI
                      </Button>
                    </div>
                  </div>

                  {/* UPI QR for customer */}
                  {paymentMethod === "Online" && upiQrUrl && (
                    <div className="flex flex-col items-center gap-2 p-3 bg-muted rounded-lg">
                      <p className="text-xs text-muted-foreground">
                        Customer scans to pay
                      </p>
                      <img
                        src={upiQrUrl}
                        alt="UPI Payment QR"
                        className="w-32 h-32"
                      />
                      <p className="text-xs font-semibold">₹{total.toFixed(2)} via UPI</p>
                    </div>
                  )}

                  <Button
                    className="w-full"
                    onClick={handleGenerateBill}
                    disabled={isPlacingOrder}
                  >
                    {isPlacingOrder ? "Processing…" : "Generate Bill"}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Receipt modal ─────────────────────────────────────────────────── */}
      <Dialog open={showReceipt} onOpenChange={(open) => { if (!open) handleReceiptClose(); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Receipt</DialogTitle>
          </DialogHeader>

          {receiptSession && (
            <div className="space-y-4 text-sm">
              <div className="text-center border-b pb-3">
                <p className="font-bold text-base">{STORE_NAME}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date().toLocaleString()}
                </p>
                <p className="text-xs text-muted-foreground">
                  Bill #{receiptSession.sessionId.slice(-8).toUpperCase()}
                </p>
              </div>

              <div className="space-y-1">
                {receiptSession.items.map((item) => (
                  <div key={item.itemId} className="flex justify-between">
                    <span>
                      {item.name} ×{item.quantity}
                    </span>
                    <span>₹{item.lineTotal.toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t pt-2 space-y-1">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span>
                    ₹
                    {receiptSession.items
                      .reduce((s, i) => s + i.lineTotal, 0)
                      .toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>GST (18%)</span>
                  <span>
                    ₹
                    {(
                      receiptSession.items.reduce((s, i) => s + i.lineTotal, 0) *
                      GST_RATE
                    ).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-base border-t pt-1">
                  <span>Total</span>
                  <span>
                    ₹
                    {(
                      receiptSession.items.reduce((s, i) => s + i.lineTotal, 0) *
                      (1 + GST_RATE)
                    ).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Payment</span>
                  <span>{paymentMethod === "Online" ? "Online / UPI" : "Cash"}</span>
                </div>
              </div>

              <p className="text-center text-xs text-muted-foreground border-t pt-2">
                Thank you for shopping!
              </p>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <Button variant="outline" className="flex-1" onClick={() => window.print()}>
              <Printer className="w-4 h-4 mr-2" />
              Print
            </Button>
            <Button className="flex-1" onClick={handleReceiptClose}>
              New Session
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Clear session confirmation ─────────────────────────────────────── */}
      <AlertDialog open={showClearConfirm} onOpenChange={setShowClearConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear session?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove all {session.items.length} scanned item
              {session.items.length !== 1 ? "s" : ""} without generating a bill.
              This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={clearSession}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Clear
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
};

export default QrScannerPage;
