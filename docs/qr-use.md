# QR Feature — User Guide

This guide explains how to use the three QR workflows as a staff member: generating QR labels for products, scanning products at the counter, and billing customers.

---

## Overview of the three workflows

```
1. GENERATE QR    →  print labels for your products
        ↓
2. SCAN PRODUCTS  →  point camera at labels as customer shops
        ↓
3. GENERATE BILL  →  see totals, choose payment, print receipt
```

---

## Workflow 1 — Generate a QR code for a product

This is done from the **Inventory** page. You need to do this once per product so you have physical labels to stick on items.

### Generate a single QR

1. Go to **Inventory** in the sidebar.
2. Find the product row you want.
3. Click the **QR icon button** (small grid icon) on the right side of that row.
4. A modal opens showing a 300 × 300 px QR code with the product name and price below it.
5. Choose what to do:

   | Button | What it does |
   |--------|-------------|
   | **Download** | Saves the QR as a PNG file to your computer |
   | **Print** | Opens a print-ready page with the QR, product name, price, and ID |

> The QR encodes: product ID, product name, and price. The scanner reads all three.

---

### Generate QR codes for multiple products at once (batch)

1. Go to **Inventory**.
2. Tick the **checkboxes** on the left of each product row you want labels for.
   - Use the checkbox in the **table header** to select or deselect all products at once.
3. Once at least one product is selected, a **"Batch QR (N)"** button appears in the top-right of the page (N = number selected).
4. Click **Batch QR (N)**. The system generates all QR codes simultaneously.
5. A grid modal opens — one QR per product, showing name and price below each.
6. Options:

   | Button | What it does |
   |--------|-------------|
   | **Save** (per QR) | Downloads that single item's QR as a PNG |
   | **Print All** | Opens a print-ready page with all selected QRs laid out in a grid — ready to cut and stick on product labels |

> **Tip:** Select all products in a category using the header checkbox, generate the batch, then print. This is useful when stocking a new shipment.

---

## Workflow 2 — Scan products (at the counter)

This is done from the **QR Scanner** page (accessible via the sidebar icon or `/scanner`).

### Starting a scan session

1. Go to **QR Scanner** in the sidebar.
2. Click **Start Scanning**.
3. Allow the camera permission when the browser asks.
4. The camera opens. A targeting overlay box appears in the centre of the feed.

### Scanning a product

1. Hold the product's QR label up to the camera so it sits inside the targeting box.
2. When the QR is read:
   - You hear a **short beep**.
   - The bottom-left shows **"Last scanned: [Product Name]"**.
   - The product appears in the **Session Bill** panel on the right.
3. Point the camera at the next product and repeat.

### Scanning the same product more than once

- If you scan the same product **within 2 seconds**, the second scan is ignored (prevents accidental double-scan while moving the label away from the camera).
- If you scan the same product **after 2 seconds**, the quantity increments by 1 in the session list.

### Removing a wrongly scanned item

- In the **Session Bill** panel, each item has a **trash icon** on the right.
- Click it to remove that item from the current bill (it does not delete anything from the database).

---

## Workflow 3 — Bill the session

After all products are scanned, the **Session Bill** panel on the right shows everything.

### Reading the bill

```
┌──────────────────────────────────────┐
│  Session Bill (3 items)              │
│                                      │
│  Wireless Headphones ×2   ₹159.98   │
│  Organic Green Tea        ₹ 12.50   │
│  Yoga Mat ×3              ₹ 89.97   │
│                                      │
│  Subtotal                 ₹262.45   │
│  GST (18%)                ₹ 47.24   │
│  Total                    ₹309.69   │
└──────────────────────────────────────┘
```

- **Subtotal** — sum of all scanned items
- **GST (18%)** — tax applied on the subtotal
- **Total** — the amount the customer pays

### Choosing a payment method

Below the totals, tap one of the two buttons:

| Button | Use when… |
|--------|-----------|
| **Cash** | Customer is paying with physical cash |
| **Online / UPI** | Customer is paying via UPI app (GPay, PhonePe, Paytm, etc.) |

### Collecting a UPI payment

1. Select **Online / UPI**.
2. A QR code appears below the buttons — this is a UPI payment QR for the exact total amount.
3. Show this QR to the customer. They scan it in their UPI app and pay.
4. Once you confirm the payment has been received, proceed to generate the bill.

> The UPI QR encodes: your store UPI ID, the exact total amount, and the session reference number.

### Generating the bill

1. Click **Generate Bill**.
2. The order is saved to the system.
3. A **Receipt** modal opens automatically.

### The receipt modal

```
         Smart Inventory
     14/04/2026, 03:42:15 PM
     Bill #A3F2B1C8

  Wireless Headphones ×2    ₹159.98
  Organic Green Tea          ₹ 12.50
  Yoga Mat ×3                ₹ 89.97

  Subtotal                   ₹262.45
  GST (18%)                  ₹ 47.24
  Total                      ₹309.69
  Payment                       Cash

      Thank you for shopping!
```

| Button | What it does |
|--------|-------------|
| **Print** | Sends the receipt to your printer |
| **New Session** | Closes the receipt and starts a fresh empty session |

---

## Clearing a session without billing

If you scanned the wrong items or need to start over without generating a bill:

1. Click the **"Clear Session"** button in the top-right of the QR Scanner page.
   - This button only appears when there are items in the session.
2. A confirmation dialog asks: *"This will remove all N scanned items…"*
3. Click **Clear** to wipe the session, or **Cancel** to go back.

> Clearing a session does **not** create an order. It only removes items from the current bill view.

---

## Session persistence

The current session is saved automatically in your browser. This means:

- If you accidentally close the tab or refresh the page, the scanned items are **not lost**.
- When you return to the QR Scanner page, your previous session is restored exactly as it was.
- The session is cleared only when you click **New Session** after generating a bill, or use **Clear Session**.

---

## Quick reference — where each action lives

| What you want to do | Page | How |
|---------------------|------|-----|
| Generate a QR for one product | Inventory | Click the QR icon button in the product row |
| Generate QRs for multiple products | Inventory | Tick checkboxes → "Batch QR (N)" button |
| Print a product QR label | Inventory | QR modal → Print |
| Start scanning products | QR Scanner | "Start Scanning" button |
| Remove a wrongly scanned item | QR Scanner | Trash icon on the item row in Session Bill |
| See the running total | QR Scanner | Session Bill panel (right side) |
| Take UPI payment | QR Scanner | Select "Online / UPI" → show QR to customer |
| Generate and print receipt | QR Scanner | "Generate Bill" → receipt modal → Print |
| Start over without billing | QR Scanner | "Clear Session" → confirm |

---

## Common issues

**Camera does not start**
- The browser needs camera permission. Click the camera icon in the browser address bar and allow access.
- On mobile, make sure the browser has camera permission in your phone settings.
- Only one browser tab can use the camera at a time — close other tabs that may be using it.

**QR code is not scanning**
- Make sure the QR label is flat (not curved) and well-lit.
- Hold it steady inside the targeting box — the scanner needs a still frame to decode.
- If the label is damaged or blurry, generate a fresh QR from the Inventory page and reprint it.

**Scanned the same item twice by accident**
- Use the trash icon in the Session Bill to remove one instance.
- Or: after removing the duplicate, scan the item once correctly to re-add it.

**Bill says "Processing…" but nothing happens**
- The system is trying to save the order to the server. If you are not logged in to the backend, the save will fail silently but the receipt will still appear so you can print it.
- For the order to persist in the database, staff must be logged in with a valid account.

**Batch QR button is not visible**
- The "Batch QR" button only appears after you tick at least one checkbox in the inventory table.
