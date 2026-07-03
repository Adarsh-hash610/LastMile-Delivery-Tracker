const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const User = require('../models/User');
const Order = require('../models/Order');
const ROLES = require('../constants/roles');
const { ORDER_STATUS } = require('../constants/orderStatus');

// @route GET /api/agents/orders  @access Private/Agent
// Agent's own assigned orders (also reachable via GET /api/orders as AGENT).
const getAssignedOrders = catchAsync(async (req, res) => {
  const filter = { assignedAgent: req.user._id };
  if (req.query.status) filter.status = req.query.status;

  const orders = await Order.find(filter)
    .populate('customer', 'name email phone')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, data: { orders } });
});

// @route PATCH /api/agents/availability  @access Private/Agent
const updateAvailability = catchAsync(async (req, res) => {
  const { isAvailable } = req.body;
  req.user.isAvailable = !!isAvailable;
  await req.user.save();
  res.status(200).json({ success: true, data: { user: req.user.toSafeObject() } });
});

// @route PATCH /api/agents/location  @access Private/Agent
const updateLocation = catchAsync(async (req, res) => {
  const { lat, lng } = req.body;
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    throw new ApiError(400, 'lat and lng must be numbers');
  }
  req.user.currentLocation = { lat, lng };
  await req.user.save();
  res.status(200).json({ success: true, data: { user: req.user.toSafeObject() } });
});

// @route GET /api/agents  @access Private/Admin
const getAllAgents = catchAsync(async (req, res) => {
  const filter = { role: ROLES.AGENT };
  if (req.query.isAvailable !== undefined) filter.isAvailable = req.query.isAvailable === 'true';
  if (req.query.zone) filter.assignedZone = req.query.zone;

  const agents = await User.find(filter).populate('assignedZone', 'name code');

  // Attach active order count for admin visibility.
  const activeCounts = await Order.aggregate([
    { $match: { status: { $nin: [ORDER_STATUS.DELIVERED, ORDER_STATUS.FAILED] }, assignedAgent: { $ne: null } } },
    { $group: { _id: '$assignedAgent', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(activeCounts.map((c) => [String(c._id), c.count]));

  const agentsWithLoad = agents.map((a) => ({
    ...a.toSafeObject(),
    activeOrderCount: countMap.get(String(a._id)) || 0,
  }));

  res.status(200).json({ success: true, data: { agents: agentsWithLoad } });
});

module.exports = { getAssignedOrders, updateAvailability, updateLocation, getAllAgents };
