# AgriConnect Lite – Direct Farm-to-Buyer Marketplace

> **Live Demo & Submission Links**
> - **Frontend (Vercel):** https://agri-connect-lite.vercel.app
> - **Backend API Health (Render):** https://agriconnect-lite.onrender.com/api/health
> - **GitHub Repository:** https://github.com/abhinaygundala4-alt/AgriConnect_Lite

---

## 1. Project Name and Description

**AgriConnect Lite** is a full-stack **MERN** web application connecting small and mid-scale Indian farmers directly with buyers for transparent, fresh produce trading.

- **Problem:** Small and mid-scale farmers frequently rely on middlemen to sell harvested produce, causing lower margins, poor pricing transparency, crop wastage, and limited market access. Buyers lack a simple way to browse fresh local crops, verify live stock, and track orders directly.
- **Solution:** Farmers publish harvested crops with live per-kg pricing (₹ INR), available quantity, harvest date, and location. Buyers browse, filter, and order directly with server-side price snapshots, atomic inventory deduction, and clear order status tracking.

> **Honest implementation note:** This is a functional, deployed full-stack MVP built for the Frigga Cloud Software Developer Intern technical assessment. Core authentication, crop CRUD, atomic ordering, stock restoration, cancellation, and live MongoDB Atlas persistence are implemented and tested. Online payments, image uploads, HTTP-only cookie auth, and multi-document MongoDB transactions are documented as future work.

---

## 2. Features and Functionality

### Public / Marketplace
- Browse available crop listings with transparent per-kg pricing (₹ INR)
- Search by crop title (regex-escaped on the server)
- Filter by category (`grain`, `vegetable`, `fruit`, `pulse`, `other`) and maximum price per kg
- Sort by newest, price low → high, price high → low, or highest stock
- Toggle to include sold-out listings alongside available ones
- Low-stock amber badge on cards where `0 < availableQtyKg <= 20`
- Dedicated crop detail page (`/crops/:id`)

### Buyer
- Register and log in with `buyer` role (JWT + `bcryptjs`)
- Place direct orders with live estimated total preview (final price calculated server-side)
- Automatic atomic stock deduction in MongoDB (listing flips to `sold_out` at `0 kg`)
- View **My Orders** with KPI summary and status filter chips (`all`, `pending`, `accepted`, `delivered`, `rejected`, `cancelled`)
- Cancel own `pending` orders (atomically restores stock to the farmer's listing)

### Farmer
- Register and log in with `farmer` role
- **Farmer Dashboard** with KPIs: Active Listings, Pending Orders, Total Stock Listed, Delivered Revenue
- Create, edit, and delete own crop listings (deletion blocked with `409 Conflict` while `pending` or `accepted` orders exist)
- Manage incoming orders with strict status transitions:
  - `pending` → `accepted` or `rejected` (rejection restores stock atomically)
  - `accepted` → `delivered` or `cancelled` (cancellation restores stock atomically)

---

## 3. Technologies Used

| Layer | Stack |
|---|---|
| **Frontend** | React 18, Vite 6, React Router DOM 7, Axios, Lucide React, Plain Modular CSS |
| **Backend** | Node.js 20+ (ES Modules), Express.js 4, Mongoose 8, `jsonwebtoken`, `bcryptjs`, `zod`, `helmet`, `cors`, `express-rate-limit`, `dotenv`, `morgan` |
| **Database** | MongoDB Atlas (production), `mongodb-memory-server` (automated tests & optional zero-setup local demo) |
| **Testing** | Node.js test runner (`node --test`), Supertest |
| **Deployment** | MongoDB Atlas (DB), Render (Backend Web Service), Vercel (Frontend SPA) |
| **AI Tool** | [Code0 VS Code Extension (`frigga.code0`)](https://marketplace.visualstudio.com/items?itemName=frigga.code0) |

---

## 4. Application Architecture

### 3-Tier Flow

```mermaid
flowchart TD
  UI[React + Vite + React Router] --> CTX[AuthContext & ToastContext]
  CTX --> AX[Axios with Bearer JWT]
  AX --> API[Express REST API]
  API --> SEC[Helmet, CORS, Auth Rate Limit]
  SEC --> AUTH[JWT Auth & Role Middleware]
  AUTH --> VAL[Zod Request Validation]
  VAL --> CTRL[Controllers]
  CTRL --> MODEL[Mongoose Models]
  MODEL --> DB[(MongoDB Atlas)]
```

### Request Lifecycle
1. React component triggers an action (e.g., place order or publish crop).
2. Axios attaches the `Authorization: Bearer <token>` header from `localStorage`.
3. Express runs security middleware (`helmet`, `cors`, auth `express-rate-limit`).
4. Route middleware verifies JWT, role (`farmer` | `buyer`), and request payload with `zod`.
5. Controller runs business logic (ownership checks, atomic `findOneAndUpdate`, snapshots).
6. Mongoose reads/writes MongoDB Atlas collections (`users`, `crops`, `orders`).
7. Central error handler returns consistent JSON errors (`400`, `401`, `403`, `404`, `409`, `500`); React updates the UI and shows a toast notification.

### Project Structure

```text
AgriConnect_Lite/
├── package.json              # Root scripts (install:all, dev:server, dev:client, seed, test, build)
├── render.yaml               # Render backend deployment blueprint
├── .gitignore
├── docs/
│   └── screenshots/          # Code0 session screenshots (code0_1.png – code0_5.png)
├── server/
│   ├── src/
│   │   ├── config/           # env.js, db.js
│   │   ├── controllers/      # authController.js, cropController.js, orderController.js
│   │   ├── middleware/       # auth.js, validate.js, notFound.js, errorHandler.js
│   │   ├── models/           # User.js, Crop.js, Order.js
│   │   ├── routes/           # authRoutes.js, cropRoutes.js, orderRoutes.js
│   │   ├── schemas/          # Zod validation schemas (auth, crop, order)
│   │   ├── utils/            # ApiError.js, asyncHandler.js
│   │   ├── app.js            # Express app factory (exported for tests)
│   │   ├── server.js         # Entry point + graceful shutdown
│   │   └── seed.js           # Idempotent Indian produce seed script
│   ├── tests/
│   │   └── api.test.js       # Integration tests (node --test + Supertest + memory server)
│   ├── package.json
│   └── .env.example
├── client/
│   ├── src/
│   │   ├── api/              # client.js (Axios instance + JWT interceptor + error helper)
│   │   ├── components/       # Navbar, Footer, CropCard, Modals, StatusBadge, ProtectedRoute
│   │   ├── context/          # AuthContext.jsx, ToastContext.jsx
│   │   ├── pages/            # Marketplace, CropDetail, Login, Register, BuyerOrders, FarmerDashboard
│   │   ├── styles/           # variables.css, global.css, layout.css (plain modular CSS)
│   │   ├── utils/            # format.js (INR, dates, quantity, initials)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vercel.json           # SPA rewrite rule for Vercel
│   ├── vite.config.js        # Dev proxy /api -> http://localhost:5000
│   ├── package.json
│   └── .env.example
└── README.md
```

### Database Collections
- **`users`** – `name`, `email` (unique, lowercase), `passwordHash` (`select: false`), `role` (`farmer` | `buyer`), `location`, `timestamps`. Indexes: `_id`, unique `email`.
- **`crops`** – `title`, `category` (`grain` | `vegetable` | `fruit` | `pulse` | `other`), `pricePerKg`, `availableQtyKg`, `harvestDate`, `location`, `farmer` (ref `User`), `status` (`available` | `sold_out`), `timestamps`. Auto-syncs `status` with `availableQtyKg`. Indexes: `{ status, category, pricePerKg }`, `{ farmer, createdAt }`, text index on `title`.
- **`orders`** – `crop` (ref `Crop`), `cropTitle`, `cropCategory`, `cropLocation` (history snapshots), `buyer` (ref `User`), `farmer` (ref `User`), `quantityKg`, `unitPrice` (price snapshot), `totalPrice` (server-calculated), `status` (`pending` | `accepted` | `rejected` | `cancelled` | `delivered`), `timestamps`. Indexes: `{ buyer, createdAt }`, `{ farmer, status, createdAt }`, `{ crop, status }`.

> **Why snapshots on `orders`?** `unitPrice`, `cropTitle`, `cropCategory`, and `cropLocation` are copied at order creation time so historical orders remain accurate even if a farmer later changes a crop's price, edits its title/location, or deletes the listing after all orders are closed.

### API Overview
All routes are prefixed with `/api`.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/health` | Public | API & MongoDB connection health check |
| `POST` | `/auth/register` | Public | Register farmer or buyer account |
| `POST` | `/auth/login` | Public | Authenticate and receive JWT + user object |
| `GET` | `/auth/me` | Authenticated | Get currently logged-in user |
| `GET` | `/crops` | Public | Browse/filter/sort crops (`?search=&category=&maxPrice=&status=&sort=`) |
| `GET` | `/crops/my-listings` | Farmer | List logged-in farmer's own crops (newest first) |
| `GET` | `/crops/:id` | Public | Get single crop listing details |
| `POST` | `/crops` | Farmer | Create crop listing |
| `PATCH` | `/crops/:id` | Farmer (owner) | Update crop listing |
| `DELETE` | `/crops/:id` | Farmer (owner) | Delete crop listing (blocked with `409` if active orders exist) |
| `POST` | `/orders` | Buyer | Place order (atomic stock deduction + snapshots) |
| `GET` | `/orders/my-orders` | Buyer | List logged-in buyer's orders |
| `PATCH` | `/orders/:id/cancel` | Buyer (owner) | Cancel own `pending` order and restore stock |
| `GET` | `/orders/incoming` | Farmer | List incoming orders for farmer's crops |
| `PATCH` | `/orders/:id/status` | Farmer (owner) | Transition order status (`accepted`, `rejected`, `cancelled`, `delivered`) |

#### Example Login Request
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "ananya@buyer.test",
  "password": "Demo@123"
}
```
Returns `{ success: true, message: "...", data: { token, user } }`. `passwordHash` is excluded at the schema level (`select: false`).

---

## 5. Setup and Installation Instructions

### Requirements
- Node.js 20+
- npm 10+
- MongoDB Atlas connection string (recommended) or local MongoDB 7+
- *Optional zero-install demo:* set `USE_MEMORY_DB=true` in `server/.env` to use `mongodb-memory-server`

### Clone and Install Dependencies
```bash
git clone https://github.com/abhinaygundala4-alt/AgriConnect_Lite.git
cd AgriConnect_Lite

# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

> **Windows / slow-network tip:** `mongodb-memory-server` downloads a local MongoDB binary during `postinstall`. If `npm install` stalls in `server/`, run:
> ```powershell
> $env:MONGOMS_DISABLE_POSTINSTALL="1"; npm install
> ```

### Configure Environment Variables
Copy `server/.env.example` → `server/.env` (never commit real `.env` files):

| Variable | Description |
|---|---|
| `PORT` | Express server port (default `5000`; injected by Render in production) |
| `NODE_ENV` | `development` or `production` |
| `MONGODB_URI` | MongoDB Atlas or local connection string (include `/agriconnect_lite`) |
| `USE_MEMORY_DB` | `true` for ephemeral RAM DB; keep `false` with Atlas / production |
| `AUTO_SEED_MEMORY_DB` | Auto-seed demo data when `USE_MEMORY_DB=true` (keep `false` in production) |
| `JWT_SECRET` | Secret used to sign JWTs (required in production) |
| `JWT_EXPIRES_IN` | Token lifetime (defaults to `7d`) |
| `CLIENT_URL` | Allowed frontend origin(s), comma-separated, no trailing slash |

Copy `client/.env.example` → `client/.env` (optional locally since Vite proxies `/api` to `http://localhost:5000`):

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL (e.g., `https://agriconnect-lite.onrender.com/api`; `/api` locally) |

---

## 6. Instructions to Run the Application

Open **two terminals** from `AgriConnect_Lite/`.

### Terminal 1 – Seed & Start Backend (`http://localhost:5000`)
```bash
cd server
npm run seed   # idempotent: creates 4 users, 8 crops, 5 orders if DB is empty
npm run dev
```
*For zero-setup local testing without Atlas, run with `USE_MEMORY_DB=true` and `AUTO_SEED_MEMORY_DB=true`.*

Backend health check: http://localhost:5000/api/health

### Terminal 2 – Start Frontend (`http://localhost:5173`)
```bash
cd client
npm run dev
```
Open http://localhost:5173

*(To test on a phone over the same Wi-Fi, run `npm run dev -- --host` inside `client/` and open the printed `Network:` URL.)*

### Demo Accounts (after `npm run seed` — also live on Atlas)
| Role | Email | Password |
|---|---|---|
| Farmer | `ramesh@farm.test` | `Demo@123` |
| Farmer | `lakshmi@farm.test` | `Demo@123` |
| Buyer | `ananya@buyer.test` | `Demo@123` |
| Buyer | `karthik@buyer.test` | `Demo@123` |

*(Demo credentials only — use separate accounts for any real deployment.)*

---

## 7. Screenshots / Demonstration

- **Live Deployed App (Vercel):** https://agri-connect-lite.vercel.app
- **Live Backend API Health (Render):** https://agriconnect-lite.onrender.com/api/health

### Code0 Session Screenshots
| Task 1 — Order Flow & Stock Guard Audit | Task 2 — Low-Stock Badge (`CropCard.jsx`) |
|---|---|
| ![Code0 Task 1](docs/screenshots/code0_1.png) | ![Code0 Task 2](docs/screenshots/code0_2.png) |

| Task 3 — Integration Tests (`api.test.js`) | Task 4 — Seed Data & Dashboard Audit |
|---|---|
| ![Code0 Task 3](docs/screenshots/code0_3.png) | ![Code0 Task 4](docs/screenshots/code0_4.png) |

| Task 5 — Security & Deployment Audit |
|---|
| ![Code0 Task 5](docs/screenshots/code0_5.png) |

---

## 8. AI Development Experience (Code0)

During development of **AgriConnect Lite**, I used the [Code0 VS Code Extension (`frigga.code0`)](https://marketplace.visualstudio.com/items?itemName=frigga.code0) inside VS Code alongside manual code review, automated tests, and browser/device testing.

**How I used Code0:**
- **Code & architecture comprehension:** Tracing atomic stock deduction, order cancellation, and status transitions across controllers, models, and tests.
- **Targeted feature implementation:** Adding a small, clean UI enhancement (low-stock warning badge on marketplace crop cards).
- **Test authoring:** Adding integration tests for query sorting and farmer listing isolation.
- **Seed data & refactor auditing:** Updating sample seed data for realistic dashboard metrics and checking for duplicated UI components.
- **Pre-deployment security review:** Auditing Express security middleware, CORS rules, Render/Vercel configs, and Axios setup before deploying.

**Verification workflow:** I treated every Code0 output as a draft rather than ground truth — checking every modified file on disk, auditing assertions and CSS diffs, running `npm test` and `npm run build`, and confirming live behavior in the browser. Doing so caught several real gaps and false positives documented below.

---

## 9. Specific Tasks Where Code0 Was Used

| # | Development Task | How Code0 Helped | What I Independently Verified | Final Outcome |
|---|---|---|---|---|
| 1 | Order flow, overselling & stock-restoration audit (`orderController.js`, `Order.js`, `Crop.js`, `api.test.js`) | Walked through `createOrder`, `cancelOrder`, and `updateOrderStatus`, mapping atomic `findOneAndUpdate` guards to tests and flagging crash-consistency windows & untested race cases. | Checked `server/src/schemas/orderSchemas.js` (not read by Code0): caught that Code0 assumed `0.004 kg` reached `createOrder` and triggered rollback, whereas Zod middleware rejects `< 0.01` with `400` before touching MongoDB. Confirmed standalone `mongodb-memory-server` doesn't support transactions. | Confirmed overselling and double-restoration guards are sound; documented the transaction tradeoff. |
| 2 | Low-stock indicator on marketplace cards (`CropCard.jsx`, `global.css`) | Added a conditional `"Low stock"` amber badge when `0 < availableQtyKg <= 20`, leaving `sold_out` crops unaffected. | Ran `npm run build` and inspected the CSS diff: noticed Code0 wrapped JSX in `<div className="crop-qty-row">` without defining `.crop-qty-row` in `global.css`. | Added `.crop-qty-row` flex layout (with `gap` instead of `margin-left`) so the badge aligns cleanly on narrow screens. |
| 3 | Integration tests for sorting & farmer isolation (`api.test.js`) | Drafted tests for `GET /api/crops?sort=price_asc` and `GET /api/crops/my-listings`, self-fixing initial `assert.notEmpty` / `cropTitle` bugs until `10/10` passed. | Audited the assertions: Code0 claimed `price_asc` checked non-decreasing order, but it only compared `prices[0] === min` and `prices[last] === max` (missing middle items). | Tightened the assertion to check every adjacent pair (`price >= arr[i - 1]`) and re-ran `npm test` (`10/10` passing). |
| 4 | Seed data update & dashboard audit (`seed.js`, `FarmerDashboardPage.jsx`) | Added a `delivered` sample order (20 kg Onions, ₹640) for `ramesh@farm.test` and confirmed both dashboard tables already reuse `StatusBadge`. | Checked `server/src/seed.js` directly (confirming required `cropCategory` and `cropLocation` snapshots were present even though Code0's summary omitted them), corrected Code0's false claim that `seed.js` had no npm script (Windows `grep` exited 1), and restarted the server to verify seeding. | `seed.js` runs cleanly (`4 users, 8 crops, 5 orders`); Ramesh's Delivered Revenue displays ₹640 on first login. |
| 5 | Security & Render/Vercel deployment audit (`app.js`, `env.js`, `render.yaml`, `vercel.json`, `client.js`) | Produced a severity-ranked audit covering CORS trailing slashes, `CLIENT_URL`/`VITE_API_URL` requirements, cold starts, `trust proxy: 1`, and Helmet. | Caught that Code0's **H1** ("`express-rate-limit` unused") was a false positive (it didn't read `authRoutes.js`, where `authLimiter` limits `/register` & `/login` to 40 req/15 min), noted Helmet CSP on a JSON API doesn't affect Vite's separate SPA, and spotted CORS returning `500` instead of `403`. | Updated `server/src/app.js` to return `ApiError(403, ...)` on disallowed CORS origins and verified `npm test` (`10/10` passing). |

---

## Additional Notes

### Testing & Bugs Fixed
Run `npm test` from the repo root (uses Node's `node --test`, `supertest`, and `mongodb-memory-server`):

- **Result: `10 / 10` passing (`0` failed)** covering health check, auth & `passwordHash` omission, role/ownership enforcement, `price_asc` sorting, `my-listings` isolation, atomic stock deduction & `sold_out` transition, order snapshots surviving edits & deletion, buyer/farmer cancel & stock restore, validation boundaries (`0.004 kg`, `1990`/`2099` harvest dates), and concurrent overselling race condition (`Promise.all` → `[201, 409]`).
- **Key bugs caught & fixed during QA:**
  - HTML5 `min="0.01" step="0.5"` rejected whole numbers like `10` → fixed to `step="0.01"`.
  - Empty-body `5xx` Vite proxy errors showed `"Invalid email or password."` → fixed in `client/src/api/client.js`.
  - Real-phone Wi-Fi testing hit dev CORS (`192.168.x.x:5173`) → allowed private LAN origins in dev only while keeping production locked to `CLIENT_URL`.
  - Disallowed CORS origin returned `500` instead of `403` → changed to `ApiError(403, ...)`.
  - Mobile polish (`390×844` + real phone): `16px` inputs (prevents iOS zoom), `42–46px` tap targets, bottom-sheet modals, `.auth-wrapper` padding, `<select>` chevron spacing, search placeholder length, footer wrap, and inline SVG favicon (removed `/favicon.ico` `404`).

### Security Highlights
- `bcryptjs` password hashing (10 rounds); `passwordHash` hidden via `select: false`
- JWT verified in `authenticate` middleware (`JWT_SECRET` required in production)
- Role gating (`requireRole`) + ownership checks on every crop/order mutation
- `zod` validation, regex-escaped search queries, `helmet`, `express-rate-limit` (`40 req / 15 min` on auth routes), `trust proxy: 1`

### Known Limitations & Future Work
- No online payment gateway (direct order request/fulfillment MVP)
- No crop image uploads (category-themed banners used instead)
- JWT stored in `localStorage` rather than `HttpOnly` Secure cookies
- No multi-document MongoDB transactions (conditional atomic updates + compensating rollback used)
- No automated frontend component tests (backend integration tests + manual desktop/mobile QA performed)
- Free-tier Render cold starts (keep warm using UptimeRobot pinging `/api/health` every 5–10 min during evaluation)

### Deployment Summary
- **Database:** MongoDB Atlas (M0 cluster, `agriconnect_lite`)
- **Backend:** Render Web Service (`server/`, `npm start`, health check `/api/health`, `render.yaml`) — https://agriconnect-lite.onrender.com
- **Frontend:** Vercel (`client/`, `npm run build`, output `dist`, SPA rewrite `client/vercel.json`) — https://agri-connect-lite.vercel.app

---
Built for the **Frigga Cloud Software Developer Intern** technical assessment. Review and understand every component before presenting or explaining it in an evaluation.
