# Last Mile Delivery Tracker

A full-stack logistics delivery management platform. Customers place delivery
orders with auto-calculated charges, admins configure zones/pricing and
manage agents, delivery agents update delivery status, and customers get
live tracking with email notifications at every step.

**Stack:** Node.js · Express.js · MongoDB · Mongoose · JWT · React · Vite · Tailwind CSS

---

## 1. Project Structure

```
lastmile-delivery-tracker/
├── backend/
│   ├── src/
│   │   ├── config/          # DB connection
│   │   ├── constants/       # roles, order status enums & transitions
│   │   ├── models/          # User, Zone, Area, RateCard, Order, TrackingHistory
│   │   ├── middleware/      # auth, role guard, validation, error handler
│   │   ├── controllers/     # route handlers
│   │   ├── routes/          # express routers
│   │   ├── services/        # rate engine, zone detection, auto-assign, email
│   │   ├── validators/      # express-validator chains
│   │   ├── utils/           # jwt, email, haversine, seed script
│   │   ├── app.js
│   │   └── server.js
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/      # Navbar, ProtectedRoute, StatusBadge, Timeline
│   │   ├── pages/           # Login, Register, Customer/Admin/Agent pages
│   │   ├── layouts/         # MainLayout
│   │   ├── context/         # AuthContext
│   │   ├── hooks/           # useAuth
│   │   ├── services/        # axios api client
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── .env.example
└── docs/
    ├── API.md
    ├── SYSTEM_DESIGN.md
    └── postman_collection.json
```

## 2. Prerequisites

- Node.js 18+
- A MongoDB database (local `mongod` or a free MongoDB Atlas cluster)
- (Optional) SMTP credentials for email notifications — the app runs fine
  without them; emails are skipped with a console warning if unset.

## 3. Backend Setup

```bash
cd backend
cp .env.example .env      # fill in MONGO_URI, JWT_SECRET, SMTP_* etc.
npm install
npm run seed               # creates admin/agent/customer demo accounts + zones/areas/rate cards
npm run dev                # starts on http://localhost:5000
```

Seeded demo accounts (password shown is the seeded password):

| Role     | Email                   | Password     |
|----------|--------------------------|--------------|
| Admin    | admin@lastmile.com       | Admin@123    |
| Agent    | agent@lastmile.com       | Agent@123    |
| Customer | customer@lastmile.com    | Customer@123 |

## 4. Frontend Setup

```bash
cd frontend
cp .env.example .env       # set VITE_API_BASE_URL if backend isn't on :5000
npm install
npm run dev                 # starts on http://localhost:5173
```

## 5. Environment Variables

See `backend/.env.example` and `frontend/.env.example` for the full list.
Key backend variables:

- `MONGO_URI` — MongoDB Atlas or local connection string
- `JWT_SECRET`, `JWT_EXPIRES_IN` — auth token signing
- `CLIENT_URL` — allowed CORS origin (your frontend URL)
- `SMTP_HOST/PORT/USER/PASS`, `EMAIL_FROM` — Nodemailer transport
- `AUTO_ASSIGN_STRATEGY` — `ZONE` (default) or `LOCATION` (Haversine)

## 6. Database Schema

**Users** — `name, email, password (hashed), phone, role (CUSTOMER|ADMIN|AGENT),
address, isAvailable, currentLocation{lat,lng}, assignedZone, isActive`

**Zones** — `name, code, description, isActive`

**Areas** — `name, pincode, city, state, zone (ref Zone), coordinates{lat,lng}, isActive`
Areas map a pincode to a Zone; this mapping drives all zone detection.

**RateCards** — `orderType (B2B|B2C), zoneRelation (INTRA_ZONE|INTER_ZONE),
fromZone (ref Zone | null for a global fallback card), baseFare, baseWeightKg,
perKgRate, codChargeType (FLAT|PERCENTAGE), codChargeValue, codMinCharge, isActive`
Unique per `(orderType, zoneRelation, fromZone)`.

**Orders** — `orderNumber, customer (ref User), createdByAdmin, pickupAddress{...,area,zone},
dropAddress{...,area,zone}, packageDetails{length,breadth,height,actualWeight,
volumetricWeight,chargeableWeight}, orderType, paymentType, charge{baseFare,
weightCharge,codCharge,totalCharge,rateCard,zoneRelation}, status, assignedAgent,
isConfirmed, failureReason, rescheduledDate, deliveredAt`

**TrackingHistory** — `order (ref Order), status, updatedBy (ref User), updatedByRole,
notes, location{lat,lng}, createdAt`
Append-only: a Mongoose `pre('findOneAndUpdate')` hook throws if any code
attempts to mutate an existing history document, guaranteeing immutability.

## 7. Rate Calculation Logic

1. **Volumetric weight** = `(length × breadth × height in cm) / 5000`
2. **Chargeable weight** = `max(actualWeight, volumetricWeight)`
3. **Zone detection**: pickup/drop pincodes are looked up in `Area` →
   resolves to a `Zone` document (no hardcoded zone logic — entirely
   admin-configured via the Zones/Areas screens).
4. **Zone relation**: `INTRA_ZONE` if pickup zone === drop zone, else `INTER_ZONE`.
5. **Rate card lookup**: finds an active `RateCard` matching
   `(orderType, zoneRelation, fromZone = pickupZone)`; falls back to a
   global card (`fromZone: null`) for the same `orderType`/`zoneRelation`
   if no zone-specific card exists. Every number used (base fare, base
   weight, per-kg rate, COD charge) comes from this MongoDB document —
   nothing is hardcoded in application code.
6. **Weight charge** = `max(0, chargeableWeight - baseWeightKg) × perKgRate`
7. **COD surcharge** (only if `paymentType === COD`): `FLAT` value or
   `PERCENTAGE` of `(baseFare + weightCharge)`, floored at `codMinCharge`.
8. **Total charge** = `baseFare + weightCharge + codCharge`.

`POST /api/orders/quote` runs this exact pipeline and returns the price
*before* the customer confirms, and `POST /api/orders` runs the identical
pipeline when actually creating the order — so the quoted price always
matches the charged price.

## 8. Auto-Assignment Logic

- **Version 1 — by zone** (`autoAssignByZone`): finds active, available
  agents whose `assignedZone` matches the order's pickup zone, then picks
  the one with the fewest current active (non-terminal) orders.
- **Version 2 — by location** (`autoAssignByLocation`): finds active,
  available agents with a known `currentLocation`, computes distance to the
  pickup coordinates using the **Haversine formula**, and picks the nearest.
- Strategy is chosen via `AUTO_ASSIGN_STRATEGY` env var or an explicit
  `strategy` field passed to `PATCH /orders/:id/auto-assign`.

## 9. Order Status Lifecycle

```
PENDING → PICKED_UP → IN_TRANSIT → OUT_FOR_DELIVERY → DELIVERED
   ↓            ↓            ↓              ↓
 FAILED ─────────────────────────────────────
   ↓
RESCHEDULED → PICKED_UP → ...
```

Agents may only perform transitions allowed by `ALLOWED_TRANSITIONS`
(`backend/src/constants/orderStatus.js`). Admins may override to any
status. Every transition writes a new, immutable `TrackingHistory`
document and triggers a status-specific email to the customer.

## 10. Failed Delivery & Reschedule Flow

1. Agent (or admin) marks an order `FAILED` with a reason.
2. Customer receives a "Delivery Attempt Failed" email.
3. Customer (or admin) calls `PATCH /orders/:id/reschedule` with a new date
   — order moves to `RESCHEDULED` and `assignedAgent` is cleared.
4. Admin manually assigns or auto-assigns a (possibly different) agent for
   the new attempt.
5. All of this is logged in the same append-only `TrackingHistory`
   collection, so the full audit trail — including the original failure —
   is preserved.

## 11. API Documentation

Full endpoint reference: [`docs/API.md`](../docs/API.md)
Postman collection: [`docs/postman_collection.json`](../docs/postman_collection.json)

## 12. System Design

See [`docs/SYSTEM_DESIGN.md`](../docs/SYSTEM_DESIGN.md).

## 13. Deployment

**Backend → Render**
1. Push `backend/` to a GitHub repo (or the repo root with a Root Directory
   setting of `backend`).
2. New Web Service on Render → connect repo → Root Directory `backend`,
   Build Command `npm install`, Start Command `npm start`.
3. Add all `.env.example` variables in Render's Environment settings.

**Frontend → Vercel**
1. Import the repo into Vercel → Root Directory `frontend`.
2. Framework preset: Vite. Build Command `npm run build`, Output `dist`.
3. Add `VITE_API_BASE_URL` pointing at your deployed Render backend
   (e.g. `https://your-api.onrender.com/api`).

**Database → MongoDB Atlas**
1. Create a free M0 cluster, add a database user, allow network access
   from `0.0.0.0/0` (or Render's IPs).
2. Copy the connection string into `MONGO_URI` on Render.

After deploying, update `CLIENT_URL` on the backend to your Vercel URL so
CORS/cookies work correctly.
