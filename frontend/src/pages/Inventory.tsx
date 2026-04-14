import { useState } from "react";
import QRCode from "qrcode";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Package,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  QrCode,
  Download,
  Printer,
} from "lucide-react";

import inventoryData from "@/data/inventory.json";

// ─── Types ───────────────────────────────────────────────────────────────────

type InventoryItem = typeof inventoryData[0];

interface SingleQrModal {
  open: boolean;
  item: InventoryItem | null;
  url: string;
}

interface BatchQrModal {
  open: boolean;
  items: Array<{ item: InventoryItem; url: string }>;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const getStatusColor = (status: string) => {
  switch (status) {
    case "In Stock":   return "bg-success text-success-foreground";
    case "Low Stock":  return "bg-warning text-warning-foreground";
    case "Critical":   return "bg-error text-error-foreground";
    default:           return "bg-muted text-muted-foreground";
  }
};

const qrPayload = (item: InventoryItem) =>
  JSON.stringify({ itemId: item.id, name: item.name, price: item.price });

const downloadQR = (url: string, item: InventoryItem) => {
  const a = document.createElement("a");
  a.href = url;
  a.download = `qr-${item.id}-${item.name.replace(/\s+/g, "-").toLowerCase()}.png`;
  a.click();
};

const printSingleQR = (url: string, item: InventoryItem) => {
  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(`
    <!DOCTYPE html><html><body style="text-align:center;font-family:sans-serif;padding:40px">
      <img src="${url}" style="width:260px;height:260px" />
      <p style="font-size:15px;font-weight:bold;margin:8px 0">${item.name}</p>
      <p style="font-size:13px;color:#555;margin:4px 0">₹${item.price} &nbsp;|&nbsp; ${item.id}</p>
    </body></html>
  `);
  win.document.close();
  win.print();
};

const printBatchQR = (items: Array<{ item: InventoryItem; url: string }>) => {
  const win = window.open("", "_blank");
  if (!win) return;
  const cells = items
    .map(
      ({ item, url }) => `
      <div style="display:inline-block;margin:12px;text-align:center;width:190px;vertical-align:top">
        <img src="${url}" style="width:180px;height:180px" />
        <p style="font-size:12px;font-weight:bold;margin:4px 0">${item.name}</p>
        <p style="font-size:11px;color:#555;margin:2px 0">₹${item.price} | ${item.id}</p>
      </div>`
    )
    .join("");
  win.document.write(
    `<!DOCTYPE html><html><body style="font-family:sans-serif;padding:20px">${cells}</body></html>`
  );
  win.document.close();
  win.print();
};

// ─── Component ───────────────────────────────────────────────────────────────

const Inventory = () => {
  // Existing stats
  const totalProducts = inventoryData.length;
  const lowStockItems = inventoryData.filter(
    (item) => item.status === "Low Stock" || item.status === "Critical"
  ).length;
  const totalValue = inventoryData.reduce(
    (sum, item) => sum + item.price * item.stock,
    0
  );
  const categories = new Set(inventoryData.map((item) => item.category)).size;

  // QR state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [qrLoadingId, setQrLoadingId] = useState<string | null>(null);
  const [batchLoading, setBatchLoading] = useState(false);
  const [singleQr, setSingleQr] = useState<SingleQrModal>({
    open: false,
    item: null,
    url: "",
  });
  const [batchQr, setBatchQr] = useState<BatchQrModal>({ open: false, items: [] });

  // Selection helpers
  const allSelected = selectedIds.size === inventoryData.length;
  const someSelected = selectedIds.size > 0;

  const toggleItem = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    setSelectedIds(
      allSelected ? new Set() : new Set(inventoryData.map((i) => i.id))
    );
  };

  // QR generation
  const openSingleQR = async (item: InventoryItem) => {
    setQrLoadingId(item.id);
    try {
      const url = await QRCode.toDataURL(qrPayload(item), { width: 300 });
      setSingleQr({ open: true, item, url });
    } finally {
      setQrLoadingId(null);
    }
  };

  const openBatchQR = async () => {
    if (!someSelected) return;
    setBatchLoading(true);
    try {
      const selected = inventoryData.filter((item) => selectedIds.has(item.id));
      const items = await Promise.all(
        selected.map(async (item) => ({
          item,
          url: await QRCode.toDataURL(qrPayload(item), { width: 220 }),
        }))
      );
      setBatchQr({ open: true, items });
    } finally {
      setBatchLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              Inventory Management
            </h1>
            <p className="text-muted-foreground">
              Manage your product inventory and stock levels
            </p>
          </div>
          <div className="flex items-center gap-2">
            {someSelected && (
              <Button
                variant="outline"
                onClick={openBatchQR}
                disabled={batchLoading}
                className="flex items-center gap-2"
              >
                <QrCode className="w-4 h-4" />
                {batchLoading
                  ? "Generating…"
                  : `Batch QR (${selectedIds.size})`}
              </Button>
            )}
            <Button className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Add Product
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Products</CardTitle>
              <Package className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalProducts}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
              <AlertTriangle className="w-4 h-4 text-warning" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-warning">{lowStockItems}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Value</CardTitle>
              <Package className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${totalValue.toFixed(2)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Categories</CardTitle>
              <Package className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{categories}</div>
            </CardContent>
          </Card>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle>Product Inventory</CardTitle>
            <CardDescription>
              View and manage all products in your inventory
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Search + filter */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search products…" className="pl-10" />
              </div>
              <Button variant="outline" className="flex items-center gap-2">
                <Filter className="w-4 h-4" />
                Filter
              </Button>
            </div>

            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    {/* Select-all checkbox */}
                    <TableHead className="w-10">
                      <Checkbox
                        checked={allSelected}
                        onCheckedChange={toggleAll}
                        aria-label="Select all"
                      />
                    </TableHead>
                    <TableHead>Product ID</TableHead>
                    <TableHead>Product Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Updated</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {inventoryData.map((product) => (
                    <TableRow
                      key={product.id}
                      data-state={selectedIds.has(product.id) ? "selected" : undefined}
                    >
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.has(product.id)}
                          onCheckedChange={() => toggleItem(product.id)}
                          aria-label={`Select ${product.name}`}
                        />
                      </TableCell>
                      <TableCell className="font-medium">{product.id}</TableCell>
                      <TableCell>{product.name}</TableCell>
                      <TableCell>{product.category}</TableCell>
                      <TableCell>{product.stock}</TableCell>
                      <TableCell>${product.price}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(product.status)}>
                          {product.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{product.lastUpdated}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          title="Generate QR"
                          onClick={() => openSingleQR(product)}
                          disabled={qrLoadingId === product.id}
                        >
                          <QrCode className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Single QR modal ───────────────────────────────────────────────── */}
      <Dialog
        open={singleQr.open}
        onOpenChange={(open) => setSingleQr((p) => ({ ...p, open }))}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>QR Code</DialogTitle>
          </DialogHeader>
          {singleQr.item && singleQr.url && (
            <div className="flex flex-col items-center gap-4">
              <img
                src={singleQr.url}
                alt={`QR for ${singleQr.item.name}`}
                className="w-64 h-64 rounded-lg border"
              />
              <div className="text-center">
                <p className="font-semibold">{singleQr.item.name}</p>
                <p className="text-sm text-muted-foreground">
                  ₹{singleQr.item.price} &nbsp;|&nbsp; {singleQr.item.id}
                </p>
              </div>
              <div className="flex gap-2 w-full">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => downloadQR(singleQr.url, singleQr.item!)}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => printSingleQR(singleQr.url, singleQr.item!)}
                >
                  <Printer className="w-4 h-4 mr-2" />
                  Print
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Batch QR modal ────────────────────────────────────────────────── */}
      <Dialog
        open={batchQr.open}
        onOpenChange={(open) => setBatchQr((p) => ({ ...p, open }))}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Batch QR Codes ({batchQr.items.length})</DialogTitle>
          </DialogHeader>

          {/* Grid of QR codes */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 py-2">
            {batchQr.items.map(({ item, url }) => (
              <div
                key={item.id}
                className="flex flex-col items-center gap-1 p-3 border rounded-lg"
              >
                <img
                  src={url}
                  alt={`QR for ${item.name}`}
                  className="w-28 h-28"
                />
                <p className="text-xs font-medium text-center leading-tight line-clamp-2">
                  {item.name}
                </p>
                <p className="text-xs text-muted-foreground">₹{item.price}</p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs gap-1 px-2"
                  onClick={() => downloadQR(url, item)}
                >
                  <Download className="w-3 h-3" />
                  Save
                </Button>
              </div>
            ))}
          </div>

          <div className="flex gap-2 pt-2 border-t">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => printBatchQR(batchQr.items)}
            >
              <Printer className="w-4 h-4 mr-2" />
              Print All
            </Button>
            <Button
              className="flex-1"
              onClick={() => setBatchQr((p) => ({ ...p, open: false }))}
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Inventory;
