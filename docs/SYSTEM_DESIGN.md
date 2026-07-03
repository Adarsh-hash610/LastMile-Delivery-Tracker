# System Design — Last Mile Delivery Tracker

## Overview

The platform is a role-based (Customer / Agent / Admin) REST API backed by
MongoDB, with a React SPA client. The design goals were: (1) pricing must be
entirely data-driven with no hardcoded rates, (2) the delivery status history
must be tamper-proof, and (3) agent assignment must support two selectable
strategies without changing the calling code.

## Rate Calculation Engine

Pricing is split across two collections so it can be reconfigured by an
admin without a deployment: **Zone** (a named service area, e.g. "North
Zone") and **RateCard** (pricing for a given `orderType` × `zoneRelation`
pair, optionally scoped to a specific pickup zone). A `RateCard` stores a
`baseFare`, the `baseWeightKg` it covers, a `perKgRate` for weight above
that, and COD surcharge rules (`FLAT` or `PERCENTAGE`, with a minimum).

The calculation pipeline (`rateCalculation.service.js`) is a pure function
chain: compute volumetric weight as `(L×B×H)/5000`, take the chargeable
weight as `max(actual, volumetric)`, resolve the zone relation
(`INTRA_ZONE` if pickup and drop zones match, else `INTER_ZONE`), fetch the
matching `RateCard` from MongoDB (falling back to a global card with
`fromZone: null` if no zone-specific card exists), then derive
`weightCharge`, `codCharge`, and `totalCharge`. Because `POST /orders/quote`
and `POST /orders` both call this exact function with the same inputs, the
price a customer sees pre-confirmation is guaranteed to equal the price
actually charged — there's no separate "preview" logic that could drift out
of sync with the "real" calculation.

Keeping pricing config in the database rather than code means admins can
add new zones, retune per-kg rates, or introduce a new B2B tier entirely
through the admin UI, with zero code changes or redeploys.

## Zone Detection

Rather than reverse-geocoding coordinates on every order (slow, and
dependent on a third-party API), zone detection is a simple, fast, and
fully admin-controlled indirection: an `Area` document maps a `pincode` to
a `Zone`. When an order is created, the pickup and drop pincodes are looked
up in `Area` to resolve their `Zone`. This means onboarding a new
serviceable pincode is a single admin form submission, and the "is this
intra- or inter-zone" decision is a simple ID comparison rather than a
geometric or geocoding computation. The tradeoff is that pincode-to-zone
mapping must be curated by the admin up front; for a system with a bounded,
known service area (as most last-mile carriers have), this is the right
tradeoff versus the latency and cost of live geocoding.

## Auto-Assignment

Two interchangeable strategies live behind one entry point,
`autoAssignAgent(order, strategyOverride)`:

- **Zone-based (v1):** filters agents to `role=AGENT, isActive, isAvailable,
  assignedZone === order.pickupZone`, then breaks ties by picking whichever
  candidate currently has the fewest non-terminal (`!DELIVERED && !FAILED`)
  orders, computed via a MongoDB aggregation. This is cheap, requires no
  location tracking from agents, and is a reasonable default for zones
  where the agent pool is small.
- **Location-based (v2):** filters to available agents with a known
  `currentLocation`, computes great-circle distance to the pickup
  coordinates for each using the Haversine formula, and picks the minimum.
  This is more precise but depends on agents periodically reporting
  location via `PATCH /agents/location`.

The strategy is chosen per-call (an admin can pass `strategy: "LOCATION"`
to `PATCH /orders/:id/auto-assign`) or defaults to the `AUTO_ASSIGN_STRATEGY`
environment variable, so an operator can switch the whole platform's default
behavior without a code change.

## Order Status Lifecycle & Immutable Tracking History

`Order.status` is a single mutable field for fast "what's the current
state" reads, but every transition also creates a new document in the
separate `TrackingHistory` collection — never an update to an existing one.
A Mongoose `pre('findOneAndUpdate')` hook on that model actively throws if
any code path attempts to mutate a history record, so immutability is
enforced at the data-access layer, not just by convention. This gives a
reliable, append-only audit trail (who changed what, when, with what notes)
independent of the current-state field, which matters for dispute
resolution and SLA reporting.

Status transitions are constrained by an explicit adjacency map
(`ALLOWED_TRANSITIONS`) for agents — e.g. an order can't jump from `PENDING`
directly to `DELIVERED` — while admins are allowed to override to any
status for exception handling, with that override itself logged as a
history entry noting it was an admin override.

## Failed Delivery Handling

A `FAILED` status triggers an immediate customer email and unlocks a single
new transition: `FAILED → RESCHEDULED`, which the customer (or admin)
triggers by supplying a new date. On reschedule, `assignedAgent` is
explicitly cleared, forcing a deliberate re-assignment (manual or
auto-assign) rather than silently retrying with an agent who may have
already moved on to other deliveries — while the original failure remains
permanently visible in the tracking timeline.
