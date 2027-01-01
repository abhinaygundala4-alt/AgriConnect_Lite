# AgriConnect Lite — Direct Farm-to-Buyer Marketplace

A full-stack **MERN** web application connecting small and mid-scale Indian farmers directly with buyers for transparent, fresh produce trading.

> **Live Demo** *(update after deploying)*
> - **Frontend (Vercel):** `https://<your-app>.vercel.app`
> - **Backend API (Render):** `https://<your-api>.onrender.com/api/health`
> - **GitHub Repository:** `https://github.com/abhinaygundala4-alt/AgriConnect_Lite`

---

## 1. Project Overview & Problem Statement

**Problem:** Small and mid-scale farmers frequently rely on intermediaries/middlemen to sell harvested crops. This results in lower farmer margins, poor pricing transparency, crop wastage, and limited market access. Buyers similarly lack a simple, direct way to browse fresh local produce, verify live stock, and track orders.

**Solution:** **AgriConnect Lite** is a role-based marketplace where:
- **Farmers** publish harvested crops with live per-kg pricing (₹ INR), available quantity, harvest date, and location, and accept, reject, or fulfill incoming orders.
- **Buyers** browse, search, filter, and sort available produce and place orders directly with server-side price snapshots and **atomic inventory deduction** in MongoDB.

---

## 2. Features & Functionality

- **JWT Authentication & Role-Based Access (`farmer` | `buyer`)**
  - Secure signup/login with `bcryptjs` password hashing (`passwordHash` hidden via `select: false`).
  - Protected backend routes (`authenticate` + `requireRole`) and React `ProtectedRoute`.
- **Public & Buyer Crop Marketplace**
  - Search by crop title (regex-escaped on the server), filter by category (`grain`, `vegetable`, `fruit`, `pulse`, `other`), maximum price per kg, and sort (newest, price low→high, price high→low, highest stock).
  - Toggle to view sold-out listings alongside active ones.
  - Dedicated crop detail page (`/crops/:id`) with direct ordering.
- **Direct Ordering & Safe Stock Control (Buyer)**
  - Server-side price calculation (`unitPrice × quantityKg`) with `unitPrice`, `cropTitle`, `cropCategory`, and `cropLocation` snapshotted on the order so later crop edits or post-fulfillment deletion never corrupt order history.
  - **Atomic stock deduction** in MongoDB via conditional `findOneAndUpdate` aggregation pipeline update (`availableQtyKg >= quantityKg`), automatically flipping crop `status` to `sold_out` when stock hits `0`.
  - Compensating rollback if order creation fails after stock deduction.
  - **Buyer order cancellation** (`PATCH /api/orders/:id/cancel`) while an order is `pending`, atomically restoring stock to the listing.
  - **My Orders** page with summary stats and status filters (`pending`, `accepted`, `delivered`, `rejected`, `cancelled`).
- **Farmer Dashboard**
  - KPI strip: Active listings, Pending orders, Total stock listed, Delivered revenue.
  - Full CRUD for own crop listings with ownership verification (create, edit, delete modal with active-order protection).
  - Incoming orders workflow with strict state-machine transitions:
    - `pending` → `accepted` or `rejected` (rejection atomically restores `availableQtyKg` and flips `status` back to `available`)
    - `accepted` → `delivered` or `cancelled` (farmer cancellation atomically restores stock)
- **Validation & Error Handling**
  - Request validation with `zod` on backend routes plus clear inline errors on frontend forms.
  - Centralized Express error middleware handling Mongoose `CastError`, `ValidationError`, duplicate keys (`11000`), JWT errors, and malformed JSON.
  - Security hardening with `helmet`, `cors` origin allowlist, and rate limiting on auth endpoints.

---

## 3. Technologies Used

| Layer | Technologies |
| --- | --- |
| **Frontend (`client/`)** | React 18, Vite 6, React Router DOM 7, Axios, Lucide React, **Plain Modular CSS** (CSS variables, Flexbox/Grid, responsive design) |
| **Backend (`server/`)** | Node.js (`>=20`, ES Modules), Express.js 4, Mongoose 8, `jsonwebtoken`, `bcryptjs`, `zod`, `helmet`, `cors`, `express-rate-limit`, `dotenv`, `morgan` |
| **Database** | MongoDB (MongoDB Atlas in production; `mongodb-memory-server` for automated tests and optional local zero-setup demo) |
| **Testing** | Node.js built-in test runner (`node --test`), Supertest, `mongodb-memory-server` |
| **Deployment** | MongoDB Atlas (DB), Render (Backend Web Service), Vercel (Frontend SPA) |
| **Dev Tools** | VS Code, Git/GitHub, **Code0 VS Code Extension (`frigga.code0`)** |

---

## 4. Application Architecture

### 3-Tier Flow
```text
React SPA (Vercel / Vite)
   │  Axios + Bearer JWT
   ▼
Express REST API (Render / Node.js)
   │  helmet → cors → rateLimit → authenticate → requireRole → zod validate → controller → errorHandler
   ▼
MongoDB (Atlas / Mongoose ODM)
   └─ Collections: users, crops, orders
```

### Folder Structure
```text
AgriConnect_Lite/
├── package.json              # Root convenience scripts
├── render.yaml               # Render backend deployment blueprint
├── .gitignore
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── config/           # env.js, db.js
│   │   ├── models/           # User.js, Crop.js, Order.js
│   │   ├── schemas/          # Zod request validation schemas
│   │   ├── middleware/       # auth.js, validate.js, notFound.js, errorHandler.js
│   │   ├── controllers/      # authController.js, cropController.js, orderController.js
│   │   ├── routes/           # authRoutes.js, cropRoutes.js, orderRoutes.js
│   │   ├── utils/            # ApiError.js, asyncHandler.js
│   │   ├── app.js            # Express app factory (exported for tests)
│   │   ├── server.js         # Entry point + graceful shutdown
│   │   └── seed.js           # Idempotent Indian produce sample data script
│   └── tests/
│       └── api.test.js       # Integration tests (real MongoDB via memory server)
└── client/
    ├── .env.example
    ├── vercel.json           # SPA rewrite rule for Vercel
    ├── vite.config.js        # Dev proxy /api -> http://localhost:5000
    ├── index.html
    └── src/
        ├── api/              # Axios instance + token interceptor + error helper
        ├── context/          # AuthContext.jsx, ToastContext.jsx
        ├── styles/           # variables.css, global.css, layout.css
        ├── utils/            # format.js (INR, dates, qty, initials)
        ├── components/       # Navbar, Footer, CropCard, Modals, StatusBadge, ProtectedRoute
        └── pages/            # Marketplace, CropDetail, Login, Register, BuyerOrders, FarmerDashboard
```

### MongoDB Collections
- **`users`**: `name`, `email` (unique, lowercase), `passwordHash` (`select: false`), `role` (`farmer` | `buyer`), `location`, `timestamps`
- **`crops`**: `title`, `category`, `pricePerKg`, `availableQtyKg`, `harvestDate`, `location`, `farmer` (ref `User`), `status` (`available` | `sold_out`), `timestamps`
- **`orders`**: `crop` (ref `Crop`), `cropTitle`, `cropCategory`, `cropLocation` (history snapshots), `buyer` (ref `User`), `farmer` (ref `User`), `quantityKg`, `unitPrice` (price snapshot), `totalPrice`, `status` (`pending` | `accepted` | `rejected` | `cancelled` | `delivered`), `timestamps`

### API Endpoint Summary

| Group | Method | Endpoint | Access |
| --- | --- | --- | --- |
| **Health** | `GET` | `/api/health` | Public |
| **Auth** | `POST` | `/api/auth/register` | Public |
| **Auth** | `POST` | `/api/auth/login` | Public |
| **Auth** | `GET` | `/api/auth/me` | Authenticated |
| **Crops** | `GET` | `/api/crops` | Public (`?search=&category=&maxPrice=&status=&sort=`) |
| **Crops** | `GET` | `/api/crops/my-listings` | Farmer |
| **Crops** | `GET` | `/api/crops/:id` | Public |
| **Crops** | `POST` | `/api/crops` | Farmer |
| **Crops** | `PATCH` | `/api/crops/:id` | Farmer (owner) |
| **Crops** | `DELETE` | `/api/crops/:id` | Farmer (owner, blocked if active orders exist) |
| **Orders** | `POST` | `/api/orders` | Buyer |
| **Orders** | `GET` | `/api/orders/my-orders` | Buyer |
| **Orders** | `PATCH` | `/api/orders/:id/cancel` | Buyer (owner, `pending` only) |
| **Orders** | `GET` | `/api/orders/incoming` | Farmer |
| **Orders** | `PATCH` | `/api/orders/:id/status` | Farmer (owner) |

---

## 5. Setup & Installation Instructions

### Prerequisites
- Node.js `>= 20.x` and npm
- MongoDB Atlas connection string (or local MongoDB server). *Alternatively, set `USE_MEMORY_DB=true` in `server/.env` to run with an ephemeral in-memory MongoDB database for quick local demos.*

### 1. Clone & install dependencies
```bash
git clone https://github.com/abhinaygundala4-alt/AgriConnect_Lite.git
cd AgriConnect_Lite
npm run install:all
```

> **Tip (Windows / slow networks):** `mongodb-memory-server` downloads a local MongoDB binary during `postinstall`. If `npm install` stalls in `server/`, run:
> ```powershell
> $env:MONGOMS_DISABLE_POSTINSTALL="1"; npm install --prefix server
> ```
> You can then connect directly to your MongoDB Atlas URI in `server/.env`.

### 2. Configure environment variables
Copy the example files (never commit real `.env` files):

```bash
# Windows PowerShell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

Update `server/.env`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/agriconnect_lite?retryWrites=true&w=majority
USE_MEMORY_DB=false
AUTO_SEED_MEMORY_DB=true
JWT_SECRET=<replace-with-a-long-random-secret-32-plus-chars>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

---

## 6. Running the Application & Tests

### Seed sample data (optional, recommended for demos)
```bash
npm run seed
```
This creates demo accounts (idempotent — skips if users already exist):
- **Farmer:** `ramesh@farm.test` / `Demo@123` (also `lakshmi@farm.test`)
- **Buyer:** `ananya@buyer.test` / `Demo@123` (also `karthik@buyer.test`)

### Start development servers (in two terminals)
```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm run dev:server

# Terminal 2 — React Frontend (http://localhost:5173)
npm run dev:client
```

### Run automated integration tests & production build
```bash
npm test      # Runs server API integration tests against mongodb-memory-server
npm run build # Builds client production bundle to client/dist
```

### Production Deployment Guide (MongoDB Atlas + Render + Vercel)
1. **MongoDB Atlas:** Create an M0 cluster, add a database user, allow Network Access (`0.0.0.0/0` for Render), and copy the connection string with `/agriconnect_lite`.
2. **Render (Backend):** Create a Web Service from this repo with Root Directory `server`, Build Command `npm install`, Start Command `npm start`, Health Check Path `/api/health`, and set `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `CLIENT_URL=https://<your-app>.vercel.app`.
3. **Vercel (Frontend):** Import this repo with Root Directory `client`, Build Command `npm run build`, Output Directory `dist`, and set `VITE_API_URL=https://<your-api>.onrender.com/api`. (`client/vercel.json` handles SPA route rewrites.)

---

## 7. Screenshots & Demo

### Code0 VS Code Extension Sessions
| Task 1 — Order Flow & Stock Guard Audit | Task 2 — Low-Stock Badge (`CropCard.jsx`) |
| --- | --- |
| ![Code0 Task 1](docs/screenshots/code0_1.png) | ![Code0 Task 2](docs/screenshots/code0_2.png) |

| Task 3 — Integration Tests (`api.test.js`) | Task 4 — Seed Data & Dashboard Audit |
| --- | --- |
| ![Code0 Task 3](docs/screenshots/code0_3.png) | ![Code0 Task 4](docs/screenshots/code0_4.png) |

| Task 5 — Security & Deployment Audit |
| --- |
| ![Code0 Task 5](docs/screenshots/code0_5.png) |

> *Optional before final submission:* Also add screenshots of the deployed **Marketplace**, **Farmer Dashboard**, and **Buyer My Orders** pages here once live on Vercel & Render.

---

## 8. AI Development Experience (Code0 VS Code Extension)

During development of **AgriConnect Lite**, I used the [Code0 VS Code Extension (`frigga.code0`)](https://marketplace.visualstudio.com/items?itemName=frigga.code0) for architecture verification, feature implementation, integration test authoring, and seed/dashboard auditing. Every suggestion and diff was independently checked against the codebase, builds, and tests before keeping:

| # | Development Task | How Code0 Helped | What I Independently Verified | Final Outcome |
| --- | --- | --- | --- | --- |
| 1 | Order flow, overselling & stock-restoration audit (`orderController.js`, `Order.js`, `Crop.js`, `api.test.js`) | Walked through `createOrder`, `cancelOrder`, and `updateOrderStatus`, mapping atomic `findOneAndUpdate` guards to test cases and flagging crash-consistency windows, silent no-op restore on deleted crops, and the untested `cancel`-vs-`accept` race. | Cross-checked against `server/src/schemas/orderSchemas.js` (which Code0 did not read): Code0 assumed `0.004 kg` hit `createOrder` and triggered a rollback, whereas Zod middleware actually rejects `< 0.01` with `400` before MongoDB is touched. Also confirmed standalone `mongodb-memory-server` doesn't support multi-document transactions. | Confirmed overselling and double-restoration guards are sound; documented the transaction tradeoff and identified the `cancel`-vs-`accept` race test as a follow-up. |
| 2 | Low-stock indicator on marketplace cards (`CropCard.jsx`, `global.css`) | Added a conditional `"Low stock"` badge next to quantity when `0 < availableQtyKg <= 20` using existing `--amber-soft` / `--amber` design tokens, keeping `sold_out` crops unaffected. | Verified `npm run build` passed and checked the CSS diff: noticed Code0 added a `.crop-qty-row` wrapper div in JSX without defining its layout rule in `global.css`. | Added the missing `.crop-qty-row` flex alignment rule (using `gap` instead of `margin-left`) so the badge aligns cleanly on narrow screens; ready for UI verification. |
| 3 | Integration tests for sorting & farmer listing isolation (`api.test.js`) | Drafted two tests covering `GET /api/crops?sort=price_asc` and `GET /api/crops/my-listings` farmer isolation & newest-first ordering, and self-corrected initial `assert.notEmpty` / `cropTitle` bugs until `npm test` passed (`10/10`). | Audited the generated test assertions: Code0 claimed the `price_asc` test checked non-decreasing order, but it only compared `prices[0] === min` and `prices[last] === max` (missing middle items). | Tightened the assertion to check every adjacent pair (`price >= arr[i - 1]`) and re-ran `npm test` (10/10 passing). |
| 4 | Seed data update & dashboard audit (`seed.js`, `FarmerDashboardPage.jsx`) | Added a `delivered` sample order (20 kg Onions, ₹640) for `ramesh@farm.test` so Farmer Dashboard shows non-zero revenue on first login, and audited `FarmerDashboardPage.jsx` confirming both tables already reuse `StatusBadge`. | Checked `server/src/seed.js` directly on disk (confirming required `cropCategory` and `cropLocation` snapshots were included even though Code0's summary omitted them), corrected Code0's false note that `seed.js` had no npm script (its Windows `grep` exited 1 — both `package.json` files define `"seed"` and `server.js` auto-runs `seedDatabase()`), and restarted the live dev server to verify seeding succeeded with 5 orders. | `seed.js` runs cleanly (`4 users, 8 crops, 5 sample orders`); Ramesh's Delivered Revenue now displays ₹640 on first login. |
| 5 | Security & Render/Vercel deployment audit (`app.js`, `env.js`, `render.yaml`, `vercel.json`, `client.js`) | Produced a severity-ranked pre-deploy audit covering CORS trailing-slash normalization, `CLIENT_URL`/`VITE_API_URL` env requirements, Render cold-start health checks, `trust proxy: 1`, and Helmet. | Independently checked every claim: caught that Code0's **H1** ("`express-rate-limit` unused") was a false positive because it didn't read `server/src/routes/authRoutes.js` (where `authLimiter` caps `/register` & `/login` at 40 req/15 min); noted **M3** (Helmet CSP) doesn't affect Vite's separately hosted SPA; and spotted that `app.js` passed a plain `Error` (HTTP `500`) instead of `ApiError(403, ...)` on disallowed CORS origins. | Updated `server/src/app.js` to return `403` for rejected CORS origins, confirmed trailing-slash handling & rate limiting are active, and documented the `CLIENT_URL` + `VITE_API_URL` deploy checklist. |

---

## 9. Known Limitations & Future Improvements

- **No payment gateway:** Orders are recorded as direct fulfillment requests without online payment processing.
- **No crop image uploads:** Category-themed visual banners are used in the MVP to keep the scope focused and avoid external object-storage dependencies.
- **JWT storage:** Tokens are stored in `localStorage` for simplicity rather than `HttpOnly` Secure cookies.
- **Free-tier cold start:** Render's free tier spins down after inactivity; the first API call after idle may take ~30–50 seconds.
- **No multi-document MongoDB transactions:** Conditional atomic updates + compensating rollback work identically on standalone MongoDB, `mongodb-memory-server`, and Atlas. For strict cross-collection crash atomicity in high-volume production, wrap order+stock writes in `session.withTransaction()` on a replica set.
- **No automated frontend component tests:** Testing currently focuses on end-to-end backend API + database integration tests and manual UI verification.

---

## License

Built for the Frigga Cloud Software Developer Intern technical assessment.
