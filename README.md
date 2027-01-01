# AgriConnect Lite – Direct Farm-to-Buyer Marketplace

AgriConnect Lite is a full-stack **MERN** web application built with React, Vite, React Router, Axios, plain modular CSS, Node.js, Express.js, MongoDB, and Mongoose.

It solves a practical Indian agri-market problem: small and mid-scale farmers often rely on middlemen, leading to lower margins, poor pricing transparency, and crop wastage. AgriConnect Lite lets farmers list harvested crops directly with live per-kg pricing (₹ INR) and lets buyers browse, filter, order, and track produce with atomic stock control.

> **Live Demo**
> - **Frontend (Vercel):** https://agri-connect-lite.vercel.app
> - **Backend API (Render):** https://agriconnect-lite.onrender.com/api/health
> - **GitHub Repository:** https://github.com/abhinaygundala4-alt/AgriConnect_Lite

> **Honest implementation note:** This is a functional, deployed full-stack MVP built for the Frigga Cloud Software Developer Intern technical assessment — not a production-certified commerce platform. Core auth, crop CRUD, atomic ordering, stock restoration, cancellation, and live MongoDB Atlas persistence are implemented and tested. Online payments, image uploads, HTTP-only cookie auth, and multi-document MongoDB transactions are noted as future enhancements.

## Technologies used

| Layer | Stack |
|---|---|
| **Frontend** | React 18, Vite 6, React Router DOM 7, Axios, Lucide React, Plain Modular CSS |
| **Backend** | Node.js 20+ (ES Modules), Express.js 4, Mongoose 8, `jsonwebtoken`, `bcryptjs`, `zod`, `helmet`, `cors`, `express-rate-limit`, `dotenv`, `morgan` |
| **Database** | MongoDB Atlas (production), `mongodb-memory-server` (automated tests & optional zero-setup local demo) |
| **Testing** | Node.js test runner (`node --test`), Supertest |
| **Deployment** | MongoDB Atlas, Render (backend), Vercel (frontend) |
| **AI Tool** | [Code0 VS Code Extension (`frigga.code0`)](https://marketplace.visualstudio.com/items?itemName=frigga.code0) |

## 1. Requirements

- Node.js 20+
- npm 10+
- MongoDB Atlas connection string (recommended) or local MongoDB 7+
- *Optional zero-install demo:* set `USE_MEMORY_DB=true` in `server/.env` to run with an ephemeral in-memory MongoDB server (`mongodb-memory-server`)

## 2. Project structure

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

## 3. Install and run

Open **two terminals** from the project root (`AgriConnect_Lite/`).

### Terminal 1 – Backend

```bash
cd server
npm install
```

> **Windows / slow-network tip:** `mongodb-memory-server` downloads a local MongoDB binary during `postinstall`. If `npm install` stalls, run:
> ```powershell
> $env:MONGOMS_DISABLE_POSTINSTALL="1"; npm install
> ```

Copy `server/.env.example` to `server/.env` and configure:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/agriconnect_lite?retryWrites=true&w=majority
USE_MEMORY_DB=false
AUTO_SEED_MEMORY_DB=false
JWT_SECRET=replace_this_with_a_long_random_secret_at_least_32_chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Seed demo data once (safe/idempotent — skips if users already exist), then start the API:

```bash
npm run seed
npm run dev
```

*For zero-setup local testing without Atlas, run with `USE_MEMORY_DB=true` and `AUTO_SEED_MEMORY_DB=true`.*

Backend health check: http://localhost:5000/api/health

### Terminal 2 – Frontend

```bash
cd client
npm install
```

Copy `client/.env.example` to `client/.env` (optional locally because Vite proxies `/api` to `http://localhost:5000`):

```env
VITE_API_URL=/api
```

Run:

```bash
npm run dev
```

Open http://localhost:5173

*(To test on a phone over the same Wi-Fi, run `npm run dev -- --host` inside `client/` and open the printed `Network:` URL.)*

## 4. Demo accounts

After `npm run seed` (also seeded on the live demo):

| Role | Email | Password |
|---|---|---|
| Farmer | `ramesh@farm.test` | `Demo@123` |
| Farmer | `lakshmi@farm.test` | `Demo@123` |
| Buyer | `ananya@buyer.test` | `Demo@123` |
| Buyer | `karthik@buyer.test` | `Demo@123` |

These are demo/development credentials only. Use separate accounts for any real deployment.

## 5. Main features

### Public / Marketplace
- Browse fresh available crop listings with transparent per-kg pricing (₹ INR)
- Search by crop title (regex-escaped on the server)
- Filter by category (`grain`, `vegetable`, `fruit`, `pulse`, `other`) and maximum price per kg
- Sort by newest, price low → high, price high → low, or highest stock
- Toggle to include sold-out listings
- Low-stock amber badge on cards where `0 < availableQtyKg <= 20`
- Dedicated crop detail page (`/crops/:id`)

### Buyer
- Register and log in with `buyer` role
- Place direct orders with live estimated total preview (final price computed server-side)
- Automatic atomic stock deduction in MongoDB (listing flips to `sold_out` at `0 kg`)
- View **My Orders** with KPI summary and status filter chips (`all`, `pending`, `accepted`, `delivered`, `rejected`, `cancelled`)
- Cancel own `pending` orders (atomically restores stock to the farmer's listing)

### Farmer
- Register and log in with `farmer` role
- **Farmer Dashboard** with KPIs: Active Listings, Pending Orders, Total Stock Listed, Delivered Revenue
- Create, edit, and delete own crop listings (deletion blocked with `409 Conflict` if `pending` or `accepted` orders exist)
- Manage incoming orders with strict status transitions:
  - `pending` → `accepted` or `rejected` (rejection restores stock atomically)
  - `accepted` → `delivered` or `cancelled` (cancellation restores stock atomically)

## 6. Architecture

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

### Request lifecycle
1. React component triggers an action (e.g., place order or publish crop).
2. Axios attaches the `Authorization: Bearer <token>` header from `localStorage`.
3. Express runs security middleware (`helmet`, `cors`, auth `express-rate-limit`).
4. Route middleware verifies JWT, role (`farmer` | `buyer`), and request payload with `zod`.
5. Controller runs business logic (ownership checks, atomic `findOneAndUpdate`, snapshots).
6. Mongoose reads/writes MongoDB Atlas collections (`users`, `crops`, `orders`).
7. Central error handler formats any errors (`400`, `401`, `403`, `404`, `409`, `500`) consistently; React updates the UI and shows a toast notification.

## 7. Database collections

- **`users`** – `name`, `email` (unique, lowercase), `passwordHash` (`select: false`), `role` (`farmer` | `buyer`), `location`, `timestamps`. Indexes: `_id`, unique `email`.
- **`crops`** – `title`, `category` (`grain` | `vegetable` | `fruit` | `pulse` | `other`), `pricePerKg`, `availableQtyKg`, `harvestDate`, `location`, `farmer` (ref `User`), `status` (`available` | `sold_out`), `timestamps`. Auto-syncs `status` with `availableQtyKg`. Indexes: `{ status, category, pricePerKg }`, `{ farmer, createdAt }`, text index on `title`.
- **`orders`** – `crop` (ref `Crop`), `cropTitle`, `cropCategory`, `cropLocation` (history snapshots), `buyer` (ref `User`), `farmer` (ref `User`), `quantityKg`, `unitPrice` (price snapshot), `totalPrice` (server-calculated), `status` (`pending` | `accepted` | `rejected` | `cancelled` | `delivered`), `timestamps`. Indexes: `{ buyer, createdAt }`, `{ farmer, status, createdAt }`, `{ crop, status }`.

**Why snapshots on `orders`?**
`unitPrice`, `cropTitle`, `cropCategory`, and `cropLocation` are copied at order time so historical orders remain accurate even if a farmer later changes a crop's price, edits its title/location, or deletes the listing after all orders are closed.

## 8. API overview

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

### Example login

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "ananya@buyer.test",
  "password": "Demo@123"
}
```

Returns `{ success: true, message: "...", data: { token, user } }`. `passwordHash` is excluded at the schema level (`select: false`) and never returned.

## 9. Authentication and security notes

- Passwords are hashed using `bcryptjs` (salt rounds: `10`).
- JWT is signed with `JWT_SECRET` (required in production — server refuses to boot without it) and defaults to `7d` expiry.
- Backend middleware verifies the JWT and role (`farmer` | `buyer`); every crop/order mutation verifies document ownership.
- `zod` validates all write and query payloads before controllers run (including `.finite().min(0.01)` before rounding and `harvestDate` bounds).
- Search input is regex-escaped on the server before querying MongoDB.
- Security headers via `helmet`; rate limiting (`express-rate-limit`, `40 req / 15 min`) on `/api/auth/register` and `/api/auth/login` with `trust proxy: 1` for Render.
- Strict CORS allowlist using `CLIENT_URL` in production (returning `403` for disallowed origins); private LAN IPs allowed only when `NODE_ENV !== 'production'` for local mobile testing.
- Conditional atomic MongoDB updates prevent overselling and double stock restoration.
- Tokens are stored in `localStorage` for MVP simplicity rather than `HttpOnly` cookies (noted under Known Limitations).

## 10. Frontend concepts demonstrated

- Functional components, hooks (`useState`, `useEffect`, `useCallback`, `useMemo`), and Context API (`AuthContext`, `ToastContext`)
- React Router v7 routes with role-aware `ProtectedRoute`
- Axios instance with request interceptor (attaches JWT), cold-start timeout (`45s`), and proxy/offline error messaging
- Reusable components (`CropCard`, `OrderModal`, `CropFormModal`, `ConfirmModal`, `StatusBadge`, `CategoryIcon`, `EmptyState`)
- Plain modular CSS (`variables.css`, `global.css`, `layout.css`) with design tokens, Flexbox/Grid, and responsive mobile breakpoints (`<= 980px`, `<= 720px`, `<= 640px`, `<= 420px`)
- Mobile UX details: `42–46px` tap targets, `16px` mobile inputs to prevent iOS auto-zoom, bottom-sheet modals with `safe-area-inset-bottom`, and zero horizontal overflow (verified at `390×844` and on a real phone)

## 11. Seed data

`npm run seed` is **idempotent** — if the `users` collection already has documents, it skips cleanly without deleting existing data. On an empty database, it creates:
- **4 users** (2 farmers: Ramesh Patel in Nashik, Lakshmi Devi in Guntur; 2 buyers: Ananya Sharma in Pune, Karthik Reddy in Hyderabad)
- **8 crops** across all 5 categories (`grain`, `vegetable`, `fruit`, `pulse`, `other`), including 1 `sold_out` listing
- **5 sample orders** across `pending`, `accepted`, and `delivered` (including Ramesh's ₹640 delivered order)

## 12. Testing

### Automated backend integration tests (`npm test`)
Uses Node's built-in test runner (`node --test`), `supertest`, and `mongodb-memory-server` (real MongoDB engine, isolated per run).

**Latest run: `10 / 10` passing (`0` failed):**
1. `GET /api/health` returns `200` and `database: connected`
2. Registering farmer & buyer accounts, duplicate email (`409`), and hiding `passwordHash`
3. `/api/auth/login` (valid & invalid `401`) and `/api/auth/me` (valid & missing token `401`)
4. Farmer role & ownership enforcement for crop CRUD + search/category/maxPrice + invalid `ObjectId` (`400`)
5. `?sort=price_asc` returns crops in true non-decreasing order (checked across every adjacent pair)
6. `GET /api/crops/my-listings` returns only the logged-in farmer's crops, newest first
7. Atomic stock deduction, `unitPrice` & `cropTitle` snapshot immutability, and auto `sold_out` flip
8. Active-order delete protection (`409`), `rejected` stock restore, double-reject guard (`409`), invalid jump blocked (`409`), and history preserved after post-delivery delete
9. Buyer cancel on `pending` order, double-cancel guard (`409`), farmer blocked on buyer route (`403`), tiny decimal `0.004` & out-of-range harvest dates (`1990` / `2099`) rejected (`400`), farmer cancel & restock on `accepted` order
10. Concurrent overselling race condition (`Promise.all` on last `10 kg` → `[201, 409]`, `3 kg` left)

### Bugs caught & fixed during testing
- **HTML5 decimal step bug:** `min="0.01" step="0.5"` rejected whole numbers like `10` (`9.51` / `10.01`) — fixed to `step="0.01"` across `OrderModal`, `CropDetailPage`, and `CropFormModal`.
- **Misleading proxy error on login:** Empty-body `5xx` Vite proxy errors showed `"Invalid email or password."` — fixed in `client/src/api/client.js` to explain the backend is unavailable/starting up.
- **Mobile LAN CORS:** Testing from a real phone on Wi-Fi (`http://192.168.x.x:5173`) failed CORS in dev — allowed private LAN origins when `NODE_ENV !== 'production'` while keeping production strictly locked to `CLIENT_URL`.
- **Mobile visual polish:** Fixed `.auth-wrapper` horizontal padding override, search placeholder truncation, `<select>` chevron spacing, footer wrapping, drawer shadow, and `/favicon.ico` `404`.
- **CORS rejection status code:** Changed rejected CORS origin from plain `Error` (`500`) to `ApiError(403, ...)`.

### Manual verification checklist
1. Register/login as Farmer and create, edit, and delete a crop listing.
2. Login as Buyer, filter/search/sort crops, and place an order; confirm stock drops immediately.
3. Try deleting a `sold_out` crop while an order is `pending` (blocked with `409`).
4. Cancel a `pending` order as Buyer and confirm stock restores.
5. Place another order → Accept → Mark Delivered as Farmer; confirm Delivered Revenue updates.
6. Refresh the browser on `/login`, `/my-orders`, or `/farmer/dashboard` (SPA rewrite verified).
7. Inspect `users`, `crops`, and `orders` in **MongoDB Atlas → Browse Collections** to confirm persistence.

## 13. Environment variables

### Backend (`server/.env`)
| Variable | Description |
|---|---|
| `PORT` | Express server port (default `5000`; injected automatically by Render) |
| `NODE_ENV` | `development` or `production` |
| `MONGODB_URI` | MongoDB Atlas or local connection string |
| `USE_MEMORY_DB` | `true` for ephemeral local RAM DB; keep `false` with Atlas / production |
| `AUTO_SEED_MEMORY_DB` | Auto-seed demo data when `USE_MEMORY_DB=true` (keep `false` in production) |
| `JWT_SECRET` | Secret string used to sign JWTs (required in production) |
| `JWT_EXPIRES_IN` | Token lifetime (defaults to `7d`) |
| `CLIENT_URL` | Allowed frontend origin(s), comma-separated, no trailing slash |

### Frontend (`client/.env` / Vercel)
| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL (e.g., `https://agriconnect-lite.onrender.com/api`; `/api` locally via Vite proxy) |

## 14. AI development experience (Code0 VS Code extension)

During development, the [Code0 VS Code Extension (`frigga.code0`)](https://marketplace.visualstudio.com/items?itemName=frigga.code0) was used for 5 specific tasks. Every output and diff was independently verified against the codebase, builds, and tests before accepting:

| # | Development Task | How Code0 Helped | What I Independently Verified | Final Outcome |
|---|---|---|---|---|
| 1 | Order flow, overselling & stock-restoration audit (`orderController.js`, `Order.js`, `Crop.js`, `api.test.js`) | Walked through `createOrder`, `cancelOrder`, and `updateOrderStatus`, mapping atomic `findOneAndUpdate` guards to tests and flagging crash-consistency windows & untested race cases. | Checked `server/src/schemas/orderSchemas.js` (not read by Code0): caught that Code0 assumed `0.004 kg` reached `createOrder` and triggered rollback, whereas Zod middleware rejects `< 0.01` with `400` before touching MongoDB. Confirmed standalone `mongodb-memory-server` doesn't support transactions. | Confirmed overselling and double-restoration guards are sound; documented the transaction tradeoff. |
| 2 | Low-stock indicator on marketplace cards (`CropCard.jsx`, `global.css`) | Added a conditional `"Low stock"` amber badge when `0 < availableQtyKg <= 20`, leaving `sold_out` crops unaffected. | Ran `npm run build` and inspected the CSS diff: noticed Code0 wrapped JSX in `<div className="crop-qty-row">` without defining `.crop-qty-row` in `global.css`. | Added `.crop-qty-row` flex layout (with `gap` instead of `margin-left`) so the badge aligns cleanly on narrow screens. |
| 3 | Integration tests for sorting & farmer isolation (`api.test.js`) | Drafted tests for `GET /api/crops?sort=price_asc` and `GET /api/crops/my-listings`, self-fixing initial `assert.notEmpty` / `cropTitle` bugs until `10/10` passed. | Audited the assertions: Code0 claimed `price_asc` checked non-decreasing order, but it only compared `prices[0] === min` and `prices[last] === max` (missing middle items). | Tightened the assertion to check every adjacent pair (`price >= arr[i - 1]`) and re-ran `npm test` (`10/10` passing). |
| 4 | Seed data update & dashboard audit (`seed.js`, `FarmerDashboardPage.jsx`) | Added a `delivered` sample order (20 kg Onions, ₹640) for `ramesh@farm.test` and confirmed both dashboard tables already reuse `StatusBadge`. | Checked `server/src/seed.js` directly (confirming required `cropCategory` and `cropLocation` snapshots were present even though Code0's summary omitted them), corrected Code0's false claim that `seed.js` had no npm script (Windows `grep` exited 1), and restarted the server to verify seeding. | `seed.js` runs cleanly (`4 users, 8 crops, 5 orders`); Ramesh's Delivered Revenue displays ₹640 on first login. |
| 5 | Security & Render/Vercel deployment audit (`app.js`, `env.js`, `render.yaml`, `vercel.json`, `client.js`) | Produced a severity-ranked audit covering CORS trailing slashes, `CLIENT_URL`/`VITE_API_URL` requirements, cold starts, `trust proxy: 1`, and Helmet. | Caught that Code0's **H1** ("`express-rate-limit` unused") was a false positive (it didn't read `authRoutes.js`, where `authLimiter` limits `/register` & `/login` to 40 req/15 min), noted Helmet CSP on a JSON API doesn't affect Vite's separate SPA, and spotted CORS returning `500` instead of `403`. | Updated `server/src/app.js` to return `ApiError(403, ...)` on disallowed CORS origins and verified `npm test` (`10/10` passing). |

### Code0 session screenshots

| Task 1 — Order Flow & Stock Guard Audit | Task 2 — Low-Stock Badge (`CropCard.jsx`) |
|---|---|
| ![Code0 Task 1](docs/screenshots/code0_1.png) | ![Code0 Task 2](docs/screenshots/code0_2.png) |

| Task 3 — Integration Tests (`api.test.js`) | Task 4 — Seed Data & Dashboard Audit |
|---|---|
| ![Code0 Task 3](docs/screenshots/code0_3.png) | ![Code0 Task 4](docs/screenshots/code0_4.png) |

| Task 5 — Security & Deployment Audit |
|---|
| ![Code0 Task 5](docs/screenshots/code0_5.png) |

## 15. Known limitations and future enhancements

- No online payment gateway (orders are direct request/fulfillment records for MVP)
- No crop image uploads (uses themed category banners in the MVP)
- JWT stored in `localStorage` rather than `HttpOnly` Secure cookies
- No multi-document MongoDB transactions (conditional atomic updates + compensating rollback work on standalone MongoDB and Atlas)
- Render free tier spins down after inactivity (~30–50s cold start on first request)
- No automated frontend component tests (verification covers backend integration tests, build checks, and manual desktop/mobile QA)

Recommended future work:
- Online payment integration (Razorpay / UPI)
- Cloudinary crop photo uploads
- `HttpOnly` cookie sessions with CSRF protection
- MongoDB multi-document transactions on replica set
- SMS/WhatsApp/email order notifications
- Mandi price trends and farmer analytics charts

## 16. Deployment

- **Database:** MongoDB Atlas (M0 cluster, `agriconnect_lite` database)
- **Backend:** Render Web Service (`server/` root directory, `npm start`, health check `/api/health`, blueprint in `render.yaml`) — https://agriconnect-lite.onrender.com
- **Frontend:** Vercel (`client/` root directory, `npm run build`, output `dist`, SPA rewrite in `client/vercel.json`) — https://agri-connect-lite.vercel.app

Always set `CLIENT_URL` on Render to the exact Vercel URL (no trailing slash) and `VITE_API_URL` on Vercel to `https://<render-app>.onrender.com/api`. Never commit `.env` files.

## 17. Author and license

- GitHub: https://github.com/abhinaygundala4-alt/AgriConnect_Lite
- Built for the **Frigga Cloud Software Developer Intern** technical assessment.

---
Review and understand every component of this implementation before presenting or explaining it in an evaluation.
