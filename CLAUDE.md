# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Buyntra is a local commerce discovery platform — a full-stack marketplace connecting customers with nearby shops, products, and services. It uses geolocation-based discovery with radius search.

## Monorepo Structure

- **`/bd`** — Backend (Node.js/Express, MongoDB via Mongoose)
- **`/frontend`** — Frontend (React 18 + Vite, Tailwind CSS v4)

Both are ES modules (`"type": "module"` in package.json).

## Development Commands

### Backend (`cd bd`)
```bash
npm run dev              # Start with nodemon (port 3000)
npm start                # Production server
npm run bootstrap        # Fresh install: build indexes, seed admin + service categories (idempotent)
npm run seed             # LOCAL ONLY: wipe users/shops/products and create demo data
npm run create-indexes   # Create MongoDB indexes
npm test                 # Jest tests
npm run lint             # ESLint
```

### Frontend (`cd frontend`)
```bash
npm run dev              # Vite dev server (port 5173, proxies /api to :3000)
npm run build            # Production build to dist/
npm run preview          # Preview production build
npm run lint             # ESLint
```

Both servers must run simultaneously for local development. The Vite config proxies `/api` requests to the backend.

## Architecture

### Backend (MVC + Service Layer)

```
bd/src/
├── controllers/    # HTTP request handlers
├── services/       # Business logic (called by controllers)
├── models/         # Mongoose schemas (User, Shop, Product, Order, Service, Appointment, etc.)
├── routes/v1/      # Express routes, all mounted under /api/v1
├── middleware/      # auth (JWT), errorHandler, rateLimiter, upload (multer), validation
├── config/         # database, constants (enums), razorpay
└── utils/          # AppError, catchAsync, logger (winston), geocoding
```

**Key patterns:**
- All routes are versioned under `/api/v1` (see `bd/src/routes/index.js`)
- `catchAsync` wrapper on all async controller methods — no manual try/catch needed
- Custom `AppError` class for operational errors with HTTP status codes
- `express-async-errors` is also loaded for safety
- JWT auth with access + refresh tokens; `protect` middleware attaches `req.user`
- Role-based access: `restrictTo('admin')`, `restrictToShopOwner`, `checkShopOwnership`

**Roles & enums** (defined in `bd/src/config/constants.js`):
- User roles: `customer`, `shop_owner`, `admin`
- Business types: `retail_store`, `service_center`, `hybrid`
- Shop verification: `pending`, `approved`, `rejected`, `suspended`
- Order status: `requested` → `accepted`/`rejected` → `completed`/`cancelled`
- Appointment status: `pending`, `confirmed`, `completed`, `cancelled`, `rescheduled`, `no_show`

### Frontend

```
frontend/src/
├── api/            # Axios instances and endpoint functions (one file per resource)
├── context/        # AuthContext, CartContext, LocationContext
├── store/          # Zustand store (authStore.js for persistent auth)
├── pages/          # Route pages grouped by feature (auth/, shop/, product/, order/, admin/, service/, booking/)
├── components/     # Reusable components; layout/ has Layout, AdminLayout, ShopLayout
├── hooks/          # Custom React hooks
└── utils/          # Helper functions
```

**Key patterns:**
- **Dual auth state**: Zustand (`authStore.js`) for persistent localStorage-backed auth AND React Context (`AuthContext`). The API layer in `api/axios.js` uses Context; `services/api.js` uses Zustand.
- **React Query** (`@tanstack/react-query`) for server state/caching
- **Three layout shells**: `Layout` (public/customer), `ShopLayout` (`/dashboard/*`), `AdminLayout` (`/admin/*`)
- **`ProtectedRoute`** component wraps role-gated routes with `requiredRole` prop
- Token refresh logic with request queuing in the axios interceptor (prevents concurrent refresh races)
- Vite proxy: `/api` → `http://localhost:3000` (configured in `vite.config.js`)

### Database

MongoDB with Mongoose. Key models:
- **Shop** uses GeoJSON `Point` for geospatial queries (2dsphere index) — location-based search is central to the app
- **User** has embedded addresses array and supports multiple roles
- **Inventory** tracks per-product-per-shop stock with low-stock alerts
- **Service/Appointment** models support the booking/scheduling feature for hybrid shops

### Payments

Razorpay integration. Config in `bd/src/config/razorpay.js`. Frontend uses `VITE_RAZORPAY_KEY_ID`.

### Deployment

Frontend deploys to Vercel (see `frontend/vercel.json` — SPA rewrite rule). Backend is a standard Node.js server.
