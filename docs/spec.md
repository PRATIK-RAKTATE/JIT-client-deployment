# Smart Inventory — Project Specification

## Overview

Smart Inventory is a full-stack inventory management system for retail stores. It allows staff to manage products, track stock levels, process orders, and analyse sales performance. Customers can browse items, manage a trolley, and check out via a QR-code-based scanner flow.

---

## Tech Stack

| Layer     | Technology                                                   |
|-----------|--------------------------------------------------------------|
| Frontend  | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, Recharts |
| Backend   | Node.js, Express 5, MongoDB, Mongoose                        |
| Auth      | JWT (access token 15 min + refresh token 7 d), bcryptjs      |
| QR        | `qrcode` (generation), `@zxing/browser` (scanning)           |
| HTTP      | Axios (frontend), Morgan + Helmet + CORS (backend)           |

---

## Repository Structure

```
Smart-Inventory/
├── backend/
│   ├── package.json
│   └── v1/src/
│       ├── index.js              # Server entry point
│       ├── app.js                # Express app factory
│       ├── config.js             # Environment config
│       ├── config/db.config.js   # MongoDB connection
│       ├── controllers/          # Route handlers
│       ├── middlewares/          # Auth, error, refresh-token
│       ├── models/               # Mongoose schemas
│       ├── routes/               # Express routers
│       └── utils/                # ApiError, ApiResponse, asyncHandler, logger, token utils
└── frontend/
    ├── index.html
    ├── vite.config.ts
    └── src/
        ├── App.tsx               # Router definition
        ├── main.tsx
        ├── pages/                # Route-level components
        ├── components/
        │   ├── layout/           # DashboardLayout (sidebar + topbar)
        │   ├── charts/           # SalesChart, CategoryChart
        │   ├── detectBills/      # QR scan helpers
        │   └── ui/               # shadcn/ui primitives
        ├── data/
        │   └── inventory.json    # Static seed data (Inventory page)
        └── hooks/                # use-toast, use-mobile
```

---

## Backend API

Base URL: `http://localhost:3000`  
API version prefix: `/api/v1`

### Health

| Method | Path      | Auth | Description                           |
|--------|-----------|------|---------------------------------------|
| GET    | `/health` | None | Returns uptime, DB connection status  |

### Auth — `/api/auth`

| Method | Path                    | Auth            | Description                                 |
|--------|-------------------------|-----------------|---------------------------------------------|
| POST   | `/register`             | None            | Create a new user (staff or customer role)  |
| POST   | `/login`                | None            | Login — sets `accessToken` & `refreshToken` cookies and returns tokens in body |
| GET    | `/check`                | JWT + Refresh   | Validate current session, return user info  |
| POST   | `/refresh`              | Refresh token   | Rotate access + refresh tokens              |
| POST   | `/logout`               | Refresh token   | Invalidate refresh token, clear cookies     |
| PUT    | `/change-password`      | JWT + Refresh   | Change password, forces re-login            |

**User model fields:** `username`, `email`, `password` (bcrypt), `role` (staff | customer), `refreshToken`

### Items — `/api/items`

All routes require JWT (`verifyJWT` middleware).

| Method | Path       | Role    | Description                        |
|--------|------------|---------|------------------------------------|
| GET    | `/`        | Any     | List all items (populated creator) |
| GET    | `/:id`     | Any     | Get single item by ID              |
| POST   | `/`        | Staff   | Create item                        |
| PUT    | `/:id`     | Staff   | Update item fields                 |
| DELETE | `/:id`     | Staff   | Delete item                        |

**Item model fields:** `name`, `description`, `price`, `quantity`, `createdBy` (ref: User)

### Customer — `/api/customer`

All routes require `authMiddleware`.

| Method | Path                  | Description                              |
|--------|-----------------------|------------------------------------------|
| GET    | `/items`              | Browse available items                   |
| POST   | `/trolly/add`         | Add item to trolly                       |
| GET    | `/trolly`             | View current trolly                      |
| DELETE | `/trolly/:itemId`     | Remove item from trolly                  |
| POST   | `/trolly/checkout`    | Checkout trolly → creates Order          |
| GET    | `/orders`             | View customer's order history            |
| PUT    | `/profile`            | Update customer profile                  |

**Trolly model fields:** `customerId`, `items[]` (itemId, name, price, quantity, total), `totalAmount`

### Cart — `/api/cart`

| Method | Path    | Auth | Description         |
|--------|---------|------|---------------------|
| POST   | `/add`  | JWT  | Add item to cart    |

### Orders — `/api/orders`

| Method | Path | Auth | Description                              |
|--------|------|------|------------------------------------------|
| POST   | `/`  | JWT  | Place an order (status auto = completed) |

**Order model fields:** `customerId`, `items[]` (itemId, name, price, quantity, total), `totalAmount`, `paymentMethod` (Cash | Online), `status` (completed)

### Scans — `/api/scans`

No auth required (scanner device endpoint).

| Method | Path | Description                              |
|--------|------|------------------------------------------|
| POST   | `/`  | Record a QR scan (itemId + price)        |
| GET    | `/`  | List all scan records                    |

**Scan model fields:** `itemId`, `price`, `timestamp`

### Invoice (model only — no routes yet)

Fields: `customer` (ref), `items[]` (item, quantity, price, total), `totalAmount`, `status` (pending | paid)

---

## Frontend

Dev server: `http://localhost:8080` (Vite)

### Routing (`src/App.tsx`)

| Path          | Component       | Description            |
|---------------|-----------------|------------------------|
| `/`           | `Login`         | Authentication gate    |
| `/dashboard`  | `Dashboard`     | Overview & metrics     |
| `/inventory`  | `Inventory`     | Stock management       |
| `/sales`      | `Sales`         | Transaction history    |
| `/analytics`  | `Analytics`     | Charts & KPIs          |
| `/customers`  | `Customers`     | Customer database      |
| `/settings`   | `Settings`      | Account & preferences  |
| `/scanner`    | `QrScanner`     | QR code scanner        |
| `*`           | `NotFound`      | 404 fallback           |

All pages except `/` are wrapped in `DashboardLayout`.

---

### Pages & Features

#### `/` — Login (`src/pages/Login.tsx`)

- Email + password form with show/hide toggle
- Demo credentials displayed on page (`admin@Inventory.com` / `admin123`)
- On success → navigates to `/dashboard`
- Toast notifications for success and error states
- Gradient background, glassmorphism card

#### `/dashboard` — Dashboard (`src/pages/Dashboard.tsx`)

- **Metric cards (4):** Total Revenue, Total Products, Low Stock Items, Today's Sales
- **Charts:** Sales Trend (line chart, 30-day), Category Performance (pie/bar chart)
- **Product Inventory table:** searchable by name/ID, columns: Product, Category, Price, Stock, Status (badge), Sales, Actions (View / Edit / Delete via dropdown)
- "Add Product" button in header

#### `/inventory` — Inventory Management (`src/pages/Inventory.tsx`)

- **Stat cards (4):** Total Products, Low Stock Items, Total Value ($), Categories count
- **Product table:** ID, Name, Category, Stock, Price, Status badge (In Stock / Low Stock / Critical), Last Updated
- Search input + Filter button
- "Add Product" button
- Data sourced from `src/data/inventory.json`

#### `/sales` — Sales Management (`src/pages/Sales.tsx`)

- **Stat cards (4):** Today's Sales ($), Transactions count, Average Order value, Unique Customers
- **Recent Transactions table:** Transaction ID, Customer, Items count, Total, Payment Method, Status badge (Completed / Pending / Failed), Date & Time, Actions (View / Receipt)
- **Payment method breakdown cards (3):** Cash, Card, Digital with % of total

#### `/analytics` — Sales Analytics (`src/pages/Analytics.tsx`)

- **KPI cards (4):** Revenue Growth %, Profit Margin %, Conversion Rate %, Customer Retention %
- **Charts:** Sales Trend (30-day line), Category Performance (pie/bar)
- **Top Performing Products list:** name, units sold, revenue, growth % badge
- **Peak Sales Hours** progress bar breakdown
- **Sales by Day** (Mon / Fri / Sat) progress bar breakdown
- Date Range picker button + Export Report button

#### `/customers` — Customer Management (`src/pages/Customers.tsx`)

- **Stat cards (4):** Total Customers, Active Customers, Avg. Order Value, Loyalty Members count
- **Customer Database table:** Avatar + name/ID, Contact Info (email + phone), Orders count, Total Spent, Last Visit, Status badge (Active / Inactive), Loyalty Tier badge (Platinum / Gold / Silver / Bronze), Actions (View / Edit)
- Search input + Filter button
- **Insight panels (3):** Top Customers ranked list, Loyalty Distribution progress bars, Recent Activity feed

#### `/settings` — Settings (`src/pages/Settings.tsx`)

- Side navigation with sections: Profile, Store Settings, Notifications, Security, Billing, Data & Privacy
- **Profile Information:** avatar upload, first/last name, email, phone
- **Store Configuration:** store name, store ID (read-only), address, timezone
- **Notification Preferences:** Low Stock Alerts, Daily Sales Reports, Customer Activity, System Updates (toggles)
- **Security & Access:** Two-Factor Authentication status badge, session timeout toggle, change password inline
- **System Preferences:** Dark Mode toggle, Auto-save toggle, Default Currency, Date Format

#### `/scanner` — QR Scanner (`src/pages/QrScanner.tsx`)

- Camera-based QR code reader using `@zxing/browser` (`BrowserMultiFormatReader`)
- Parses QR data: `{ itemId: string, price: number }` (JSON or key:value fallback)
- On scan: shows parsed data, provides "Send to Backend" button → `POST /api/scans`
- Running total price accumulator (₹)
- "Scan Again" flow resets and reopens camera
- Error display for camera permission denial or backend failures

---

## Layout — DashboardLayout (`src/components/layout/DashboardLayout.tsx`)

- **Sidebar (272 px):** fixed desktop, slide-in drawer on mobile
  - Brand logo (Package icon + "Inventory" text)
  - Navigation links: Dashboard, Inventory, Sales, Analytics, Customers, Settings
  - User dropdown (avatar, name, email): Profile, Dark/Light Mode toggle, Sign Out
- **Topbar:** sticky, blur backdrop, notification bell with red dot indicator, hamburger menu (mobile)
- **Main content:** `<main>` with `p-6` padding, renders `children`

---

## Data Models Summary

| Model   | Key Fields                                                  |
|---------|-------------------------------------------------------------|
| User    | username, email, password, role (staff\|customer), refreshToken |
| Item    | name, description, price, quantity, createdBy               |
| Trolly  | customerId, items[], totalAmount                            |
| Order   | customerId, items[], totalAmount, paymentMethod, status     |
| Scan    | itemId, price, timestamp                                    |
| Invoice | customer, items[], totalAmount, status (pending\|paid)     |

---

## Authentication Flow

```
Client                  Backend
  |                        |
  |-- POST /api/auth/login -->
  |<-- accessToken (15m) + refreshToken (7d) in cookies + body --|
  |                        |
  |-- GET /api/... (accessToken cookie) -->
  |                        |-- verifyJWT middleware
  |                        |-- if expired → refreshTokenMiddleware rotates tokens
  |<-- 200 data --|
  |                        |
  |-- POST /api/auth/logout (refreshToken) -->
  |                        |-- clear DB refreshToken + cookies
  |<-- 200 Logged out --|
```

---

## Environment Variables (backend)

```
PORT=3000
MONGODB_URI=
ACCESS_TOKEN_SECRET=
REFRESH_TOKEN_SECRET=
ACCESS_TOKEN_EXPIRY=15m
REFRESH_TOKEN_EXPIRY=7d
BCRYPT_SALT_ROUNDS=10
API_VERSION=v1
NODE_ENV=development
CORS_ORIGIN=http://localhost:8080
```

---

## Running the Project

```bash
# Backend
cd backend
npm run dev          # nodemon v1/src/index.js → http://localhost:3000

# Frontend
cd frontend
npm run dev          # Vite → http://localhost:8080
```
