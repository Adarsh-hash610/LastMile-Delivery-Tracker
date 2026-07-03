# API Documentation

Base URL: `http://localhost:5000/api` (or your deployed backend + `/api`)

Authentication: send the JWT either as `Authorization: Bearer <token>` or
rely on the `token` httpOnly cookie set automatically on login/register.

All responses follow the shape:
```json
{ "success": true, "data": { ... } }
```
or on error:
```json
{ "success": false, "message": "...", "errors": [ { "field": "...", "message": "..." } ] }
```

---

## Auth

### POST /auth/register
Public. Registers a new CUSTOMER account.
```json
{ "name": "Jane Doe", "email": "jane@example.com", "password": "secret123", "phone": "9876543210", "address": "optional" }
```

### POST /auth/login
Public.
```json
{ "email": "jane@example.com", "password": "secret123" }
```

### POST /auth/logout
Private. Clears the auth cookie **and** increments the calling user's
`tokenVersion`, which immediately invalidates every previously-issued JWT
for that user (not just the cookie on the current browser). A token
belonging to a different user can only invalidate that other user's own
sessions when used to call this endpoint — never anyone else's.

### GET /auth/me
Private. Returns the current authenticated user.

### POST /auth/create-user
Private/Admin. Creates an ADMIN or AGENT account.
```json
{ "name": "Agent Bob", "email": "bob@lastmile.com", "password": "secret123", "phone": "9876500000", "role": "AGENT", "assignedZone": "<zoneId>" }
```

---

## Zones — `/zones`  (Admin write, any authenticated role read)
- `GET /zones?isActive=true`
- `GET /zones/:id`
- `POST /zones` `{ name, code, description }`
- `PUT /zones/:id` `{ name?, code?, description?, isActive? }`
- `DELETE /zones/:id`

## Areas — `/areas`  (Admin write, any authenticated role read)
- `GET /areas?zone=<id>&pincode=<pincode>&isActive=true`
- `GET /areas/:id`
- `POST /areas` `{ name, pincode, city, state, zone, coordinates: { lat, lng } }`
- `PUT /areas/:id`
- `DELETE /areas/:id`

## Rate Cards — `/rate-cards`  (Admin write, any authenticated role read)
- `GET /rate-cards?orderType=B2C&zoneRelation=INTRA_ZONE`
- `GET /rate-cards/:id`
- `POST /rate-cards`
```json
{
  "orderType": "B2C",
  "zoneRelation": "INTRA_ZONE",
  "fromZone": null,
  "baseFare": 40,
  "baseWeightKg": 1,
  "perKgRate": 15,
  "codChargeType": "FLAT",
  "codChargeValue": 20,
  "codMinCharge": 20
}
```
- `PUT /rate-cards/:id`
- `DELETE /rate-cards/:id`

---

## Orders — `/orders`

### POST /orders/quote
Private/Customer,Admin. Returns the calculated charge **without** creating
an order. Body is identical to `POST /orders` (below, minus `customerId`).

### POST /orders
Private/Customer,Admin.
```json
{
  "pickupAddress": {
    "fullAddress": "123 Main St", "pincode": "226010", "city": "Lucknow", "state": "UP",
    "contactName": "Jane Doe", "contactPhone": "9876543210",
    "coordinates": { "lat": 26.8467, "lng": 81.0079 }
  },
  "dropAddress": {
    "fullAddress": "45 Park Rd", "pincode": "226001", "city": "Lucknow", "state": "UP",
    "contactName": "Recipient Name", "contactPhone": "9876500001",
    "coordinates": { "lat": 26.85, "lng": 80.95 }
  },
  "packageDetails": { "length": 20, "breadth": 15, "height": 10, "actualWeight": 1.2, "description": "Books" },
  "orderType": "B2C",
  "paymentType": "COD",
  "customerId": "optional — admin only, creates order on behalf of this customer"
}
```

### PATCH /orders/:id/confirm
Private/Customer,Admin. Confirms a pending order.

### GET /orders
Private. Customers see their own orders; agents see assigned orders; admins
see all and can filter:
`?status=&zone=&agent=&orderType=&paymentType=&page=&limit=`

### GET /orders/:id
Private (owner, assigned agent, or admin).

### GET /orders/:id/tracking
Private (owner, assigned agent, or admin). Returns `{ order, history[] }`.

### PATCH /orders/:id/status
Private/Agent,Admin. `{ "status": "PICKED_UP", "notes": "optional" }`
Agents must follow the allowed state machine; admins can override to any status.

### PATCH /orders/:id/reschedule
Private/Customer,Admin. Only valid when order status is `FAILED`.
`{ "newDate": "2026-07-10" }`

### PATCH /orders/:id/assign-agent
Private/Admin. `{ "agentId": "<userId>" }`

### PATCH /orders/:id/auto-assign
Private/Admin. `{ "strategy": "ZONE" }` (or `"LOCATION"`; optional, defaults
to `AUTO_ASSIGN_STRATEGY` env var).

### GET /orders/dashboard/stats
Private/Admin. Returns `{ totalOrders, statusBreakdown, totalRevenueDelivered, availableAgents }`.

---

## Agents — `/agents`

- `GET /agents?isAvailable=true&zone=<id>` — Private/Admin — lists all agents with active order counts.
- `GET /agents/orders?status=` — Private/Agent — the calling agent's assigned orders.
- `PATCH /agents/availability` — Private/Agent — `{ "isAvailable": true }`
- `PATCH /agents/location` — Private/Agent — `{ "lat": 26.84, "lng": 81.00 }`

## Admin — `/admin`

- `GET /admin/customers` — Private/Admin
- `GET /admin/users?role=AGENT` — Private/Admin
- `PATCH /admin/users/:id/status` — Private/Admin — `{ "isActive": false }`

## Health

- `GET /health` — Public — `{ success, message, timestamp }`
