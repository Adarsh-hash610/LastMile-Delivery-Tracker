const User = require('../models/User');
const Order = require('../models/Order');
const ApiError = require('../utils/ApiError');
const ROLES = require('../constants/roles');
const { ORDER_STATUS } = require('../constants/orderStatus');
const { haversineDistanceKm } = require('../utils/haversine');

/**
 * Returns the current active order count for each candidate agent, so we can
 * prefer the least-busy agent when multiple candidates tie on other criteria.
 */
const getActiveOrderCounts = async (agentIds) => {
  const counts = await Order.aggregate([
    {
      $match: {
        assignedAgent: { $in: agentIds },
        status: { $nin: [ORDER_STATUS.DELIVERED, ORDER_STATUS.FAILED] },
      },
    },
    { $group: { _id: '$assignedAgent', count: { $sum: 1 } } },
  ]);

  const map = new Map(counts.map((c) => [String(c._id), c.count]));
  return map;
};

/**
 * VERSION 1: Assign by pickup zone.
 * Picks an available, active agent whose assignedZone matches the order's
 * pickup zone. Among candidates, prefers the one with fewest active orders.
 */
const autoAssignByZone = async (order) => {
  const candidates = await User.find({
    role: ROLES.AGENT,
    isActive: true,
    isAvailable: true,
    assignedZone: order.pickupAddress.zone,
  });

  if (candidates.length === 0) {
    throw new ApiError(
      422,
      'No available delivery agent found for this pickup zone. Please assign manually or try again later.'
    );
  }

  const counts = await getActiveOrderCounts(candidates.map((c) => c._id));
  candidates.sort(
    (a, b) => (counts.get(String(a._id)) || 0) - (counts.get(String(b._id)) || 0)
  );

  return candidates[0];
};

/**
 * VERSION 2: Assign by nearest available agent using the Haversine formula,
 * based on each agent's last known currentLocation vs the order's pickup
 * coordinates.
 */
const autoAssignByLocation = async (order) => {
  const candidates = await User.find({
    role: ROLES.AGENT,
    isActive: true,
    isAvailable: true,
    'currentLocation.lat': { $ne: null },
    'currentLocation.lng': { $ne: null },
  });

  if (candidates.length === 0) {
    throw new ApiError(
      422,
      'No available delivery agent with a known location found. Please assign manually.'
    );
  }

  const pickupCoords = order.pickupAddress.coordinates;

  const ranked = candidates
    .map((agent) => ({
      agent,
      distanceKm: haversineDistanceKm(pickupCoords, agent.currentLocation),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  return ranked[0].agent;
};

/**
 * Entry point used by controllers. Strategy is configurable via
 * process.env.AUTO_ASSIGN_STRATEGY ('ZONE' | 'LOCATION') or an explicit
 * override passed in by the admin.
 */
const autoAssignAgent = async (order, strategyOverride) => {
  const strategy = strategyOverride || process.env.AUTO_ASSIGN_STRATEGY || 'ZONE';

  if (strategy === 'LOCATION') {
    return autoAssignByLocation(order);
  }
  return autoAssignByZone(order);
};

module.exports = { autoAssignByZone, autoAssignByLocation, autoAssignAgent };
