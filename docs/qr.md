# QR Feature Specification

## What This Feature Does

The QR system connects physical products to the digital inventory. Every product gets a QR code that encodes its identity and price. Staff scan those codes at the point of receiving or selling goods — each scan is recorded as a session event, and at the end of the session a bill is generated for everything scanned.

There are three sub-features:

1. **QR Generation** — produce a QR code image for one product or a whole batch
2. **Scan to Inventory** — use the camera to scan a product's QR and add it to the current session
3. **Session Billing** — review the scanned items, see the running total, and generate a bill

---

## Current State (What Already Exists)

### Backend

| File | What it does |
|------|--------------|
| `backend/v1/src/gererateQr/gererate.js` | Script: embeds `{ itemId, price }` as JSON into a 300 px PNG via the `qrcode` npm package |
| `backend/v1/src/qr/qrcode.js` | Script: generates a UPI deep-link QR (`upi://pay?...`) for a fixed ₹1 payment to a hardcoded UPI ID |
| `backend/v1/src/models/scan.model.js` | Mongoose schema: `{ itemId: String, price: Number, timestamp: Date }` |
| `backend/v1/src/controllers/scan.controller.js` | `createScan` — saves one scan record + returns aggregate total; `getAllScans` — returns all scans sorted newest first |
| `backend/v1/src/routes/scan.route.js` | `POST /api/scans` and `GET /api/scans` (no auth guard) |

### Frontend

| File | What it does |
|------|--------------|
| `frontend/src/pages/QrScanner.tsx` | Full page scanner: opens back camera → continuous decode loop with `@zxing/browser` → on hit: parses JSON/key-value QR → shows result card → "Send to Backend" button → `POST /api/scans` → accumulates running total |
| `frontend/src/components/detectBills/scanQr.tsx` | Alternative component using `react-web-qr-reader`, feeds raw text to `DecodeQr` |
| `frontend/src/components/detectBills/DecodeQr.tsx` | Receives raw QR text, parses and displays it |

### QR Data Format (current)

```json
{ "itemId": "001", "price": 20 }
```

---

## Full Feature Design

---

### Feature 1 — QR Generation

#### 1a. Single Product QR

Generate a QR code for one specific product from the inventory.

**What gets encoded:**

```json
{
  "itemId": "<MongoDB _id or SKU>",
  "name": "Product Name",
  "price": 99.99
}
```

**Flow:**

```
Staff opens Inventory page
  → clicks "Generate QR" on any product row
  → modal opens showing the QR image (300×300 px)
  → buttons: Download PNG  |  Print
```

**Backend endpoint needed:**

```
GET /api/items/:id/qr
```

- Fetches item from DB
- Uses `qrcode` to generate a base64 data URL
- Returns `{ qrDataUrl: "data:image/png;base64,..." , item: { id, name, price } }`

**Frontend:**

- QR image rendered as `<img src={qrDataUrl} />`
- Download: create an `<a href={qrDataUrl} download="item-{id}.png">` and click it
- Print: open QR in a new window and call `window.print()`

---

#### 1b. Batch QR Generation

Generate QR codes for multiple products at once (e.g., all products, or a filtered selection of 10).

**Use cases:**
- Printing QR labels for a new stock delivery
- Reprinting damaged labels for a specific category

**Flow:**

```
Staff opens Inventory page
  → selects products via checkboxes (or "Select All")
  → clicks "Generate Batch QR"
  → modal shows a grid: one QR image per selected product with name + price label below
  → buttons: Download ZIP  |  Print All
```

**Backend endpoint needed:**

```
POST /api/items/qr/batch
Body: { itemIds: ["id1", "id2", ...] }
```

- Fetches all requested items
- Generates a QR data URL for each
- Returns array: `[{ itemId, name, price, qrDataUrl }, ...]`

**Frontend:**

- Renders a print-ready grid layout (2 or 4 per row)
- Each cell: QR image + item name + price in small text below
- "Download ZIP": uses `JSZip` to bundle all PNG files, then triggers download
- "Print All": opens a styled print window with the grid

**Batch size limit:** 50 items per request (prevent memory issues).

---

### Feature 2 — Scan to Inventory (Session Scan)

Staff point the device camera at a product QR. Each successful scan adds that item to the current in-memory session. The session persists until the staff either generates a bill or clears it.

#### Session Concept

A **scan session** is a temporary collection of scanned items with a running total. It represents one "receiving run" or one "billing event" — e.g., scanning everything a customer brings to the counter.

Sessions are currently per-browser (stored in component state). For persistence across page reloads, sessions should be stored in `localStorage` keyed by a `sessionId`.

**Session object shape:**

```ts
interface ScanSession {
  sessionId: string;          // uuid, generated on first scan
  startedAt: string;          // ISO timestamp
  items: SessionItem[];
  totalAmount: number;
}

interface SessionItem {
  itemId: string;
  name: string;
  price: number;
  quantity: number;           // increments if same item scanned again
  lineTotal: number;          // price × quantity
}
```

#### Scan Flow

```
Staff opens /scanner page
  → camera starts automatically (back-facing)
  → continuous decode loop runs
  → QR detected:
      → parse { itemId, name, price }
      → if itemId already in session → increment quantity
      → else → add new SessionItem
      → update totalAmount
      → POST /api/scans  (records the individual scan event in DB)
      → play a success beep (short audio feedback)
      → camera resumes immediately for next scan (no manual restart needed)
  → session items list shown below the camera feed
  → each row: name, qty, unit price, line total, remove button
```

#### Duplicate Scan Handling

If the same `itemId` is scanned again within the same session, quantity increments by 1 rather than adding a duplicate row.

#### Remove Item

Staff can tap the trash icon on any session row to remove it. This does **not** delete the scan record from the DB — it only removes it from the current bill session.

---

### Feature 3 — Session Billing

After all items are scanned, the staff generates a bill for the session.

#### Bill Summary Panel

Shown on the `/scanner` page below the item list:

```
┌─────────────────────────────────────────┐
│  Session Bill                           │
│─────────────────────────────────────────│
│  Wireless Headphones × 2    ₹ 179.98   │
│  Coffee Beans               ₹  24.99   │
│  Yoga Mat × 3               ₹ 104.97   │
│─────────────────────────────────────────│
│  Subtotal                   ₹ 309.94   │
│  Tax (18% GST)              ₹  55.79   │
│  Total                      ₹ 365.73   │
│─────────────────────────────────────────│
│  [ Cash ]  [ Online/UPI ]              │
│  [ Generate Bill ]  [ Clear Session ]  │
└─────────────────────────────────────────┘
```

#### Payment Method

Two options: **Cash** or **Online/UPI**.

- **Cash** → just records the order with `paymentMethod: "Cash"`
- **Online/UPI** → generates a UPI deep-link QR (like `backend/v1/src/qr/qrcode.js` already does) for the exact total amount, displayed as a payment QR the customer scans on their phone

**UPI QR payload:**

```
upi://pay?pa=<store_upi_id>&pn=<store_name>&am=<totalAmount>&cu=INR&tn=Bill-<sessionId>&tr=<sessionId>
```

#### Generate Bill

On confirm:

1. `POST /api/orders` with the session items and payment method
2. Backend creates an Order document (existing model supports this)
3. Frontend shows a printable receipt modal:
   - Store name + date/time
   - Item list with quantities and prices
   - Payment method
   - Total
   - "Print Receipt" button

4. Session is cleared from localStorage

#### Clear Session

Discards all scanned items from the current session without creating an order. Asks for confirmation before clearing.

---

## Backend Endpoints — Full QR Feature

| Method | Path                    | Auth  | Description                                    |
|--------|-------------------------|-------|------------------------------------------------|
| GET    | `/api/items/:id/qr`     | JWT   | Generate QR data URL for single item           |
| POST   | `/api/items/qr/batch`   | JWT   | Generate QR data URLs for multiple items       |
| POST   | `/api/scans`            | None  | Record a single scan event                     |
| GET    | `/api/scans`            | JWT   | List all scan records                          |
| GET    | `/api/scans/session/:id`| JWT   | Get all scans for a specific session (future)  |
| POST   | `/api/orders`           | JWT   | Place order from session bill                  |

---

## QR Data Format (standardised)

All QR codes in this system encode a JSON string:

```json
{
  "itemId": "64f1a2b3c4d5e6f7a8b9c0d1",
  "name": "Wireless Headphones",
  "price": 89.99
}
```

The scanner must accept two fallback formats for backwards compatibility with older labels:

1. **JSON string** (primary): `{"itemId":"001","price":20}`
2. **Key-value string** (legacy): `itemId:001 price:20`

Parser logic (already in `QrScanner.tsx`):

```ts
const parseQrData = (raw: string): { itemId: string; name?: string; price: number } => {
  try {
    return JSON.parse(raw.trim().replace(/'/g, '"'));
  } catch {
    const match = raw.match(/itemId\s*[:=]\s*(\w+).*price\s*[:=]\s*([\d.]+)/i);
    if (match) return { itemId: match[1], price: Number(match[2]) };
    throw new Error("Invalid QR code format");
  }
};
```

---

## Frontend Pages / Components

### `/scanner` page (`QrScanner.tsx`) — redesigned layout

```
┌──────────────────────────────────────────────────────┐
│  QR Scanner                              [Clear ×]   │
│──────────────────────────────────────────────────────│
│                                                      │
│   ┌──────────────────┐   ┌────────────────────────┐  │
│   │                  │   │  Session Items (3)      │  │
│   │   Camera Feed    │   │  ────────────────────  │  │
│   │   [live video]   │   │  Headphones ×2  179.98 │  │
│   │                  │   │  Coffee Beans   24.99  │  │
│   └──────────────────┘   │  Yoga Mat ×3   104.97  │  │
│   Scanning...            │                        │  │
│                          │  ──────────────────    │  │
│                          │  Subtotal:   ₹309.94   │  │
│                          │  GST (18%):  ₹ 55.79   │  │
│                          │  Total:      ₹365.73   │  │
│                          │                        │  │
│                          │  [Cash] [Online/UPI]   │  │
│                          │  [Generate Bill]       │  │
│                          └────────────────────────┘  │
└──────────────────────────────────────────────────────┘
```

### Inventory page additions

- Checkbox column on each row (for batch selection)
- "Generate QR" icon button per row → single QR modal
- "Generate Batch QR" button in header (enabled when ≥1 item selected)
- QR modal: image preview + Download PNG + Print buttons
- Batch QR modal: grid of QR images + Download ZIP + Print All buttons

---

## UPI Payment QR

When the staff selects **Online/UPI** as payment method, a second QR is shown for the customer to pay:

```
Store UPI ID: stored in Settings (store_upi_id env var or DB config)
Amount: session totalAmount (after tax)
Note: Bill-{sessionId}
```

This QR is generated on the frontend using `qrcode` (browser build) — no additional backend call needed.

---

## Scan Audio Feedback

On each successful scan, play a short 200 ms beep using the Web Audio API:

```ts
const playBeep = () => {
  const ctx = new AudioContext();
  const osc = ctx.createOscillator();
  osc.connect(ctx.destination);
  osc.frequency.value = 880;
  osc.start();
  osc.stop(ctx.currentTime + 0.15);
};
```

No external dependency needed.

---

## Data Flow Summary

```
[Product in DB]
     │
     ▼
GET /api/items/:id/qr
     │
     ▼
[QR PNG printed on product label]
     │
     ▼  (physical scan at counter)
[Camera reads QR]
     │
     ▼
parseQrData() → { itemId, name, price }
     │
     ├──► POST /api/scans     (log individual scan event)
     │
     └──► session state       (add/increment item in UI)
               │
               ▼  (staff clicks Generate Bill)
         POST /api/orders     (creates Order in DB)
               │
               ▼
         [Printable Receipt modal]
               │
               └──► (if UPI) show UPI QR for customer to pay
```

---

## What Needs to Be Built

| # | Task | Where |
|---|------|--------|
| 1 | `GET /api/items/:id/qr` endpoint | Backend |
| 2 | `POST /api/items/qr/batch` endpoint | Backend |
| 3 | Checkbox selection + "Generate QR" button on Inventory page | Frontend |
| 4 | Single QR modal (preview + download + print) | Frontend |
| 5 | Batch QR modal (grid + ZIP download + print) | Frontend |
| 6 | Refactor `/scanner` page: split-layout with live session list | Frontend |
| 7 | Session state management with `localStorage` persistence | Frontend |
| 8 | Duplicate scan → increment quantity logic | Frontend |
| 9 | Running bill panel with subtotal + GST + total | Frontend |
| 10 | Cash / Online/UPI payment method selector | Frontend |
| 11 | UPI QR generation for exact bill amount | Frontend |
| 12 | Connect "Generate Bill" to `POST /api/orders` | Frontend + Backend |
| 13 | Printable receipt modal | Frontend |
| 14 | Beep on scan | Frontend |
| 15 | Clear session with confirmation | Frontend |
