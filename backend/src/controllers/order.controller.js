const mongoose = require('mongoose');
const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const Order = require('../models/Order');
const TrackingHistory = require('../models/TrackingHistory');
const User = require('../models/User');
const ROLES = require('../constants/roles');
const { ORDER_STATUS, ALLOWED_TRANSITIONS } = require('../constants/orderStatus');

const { detectPickupAndDropZones } = require('../services/zoneDetection.service');
const { calculateOrderCharge } = require('../services/rateCalculation.service');
const { autoAssignAgent } = require('../services/autoAssign.service');
const {
  sendOrderCreatedEmail,
  sendOrderStatusEmail,
  sendRescheduledEmail,
} = require('../services/email.service');

const generateOrderNumber = () => {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `LM-${ts}-${rand}`;
};

/**
 * Shared helper: given raw pickup/drop/package input, resolves zones and
 * runs the rate calculation engine. Used both by the "get quote" endpoint
 * and order creation, so the price shown pre-confirmation is guaranteed to
 * match the price actually charged.
 */
const buildQuote = async ({ pickupAddress, dropAddress, packageDetails, orderType, paymentType }) => {
  const { pickup, drop } = await detectPickupAndDropZones(
    pickupAddress.pincode,
    dropAddress.pincode
  );

  const result = await calculateOrderCharge({
    packageDetails,
    orderType,
    paymentType,
    pickupZoneId: pickup.zone._id,
    dropZoneId: drop.zone._id,
  });

  return { pickup, drop, result };
};

// @route POST /api/orders/quote  @access Private/Customer,Admin
// Returns the calculated charge WITHOUT creating an order, so the customer
// can see the price before confirming.
const getQuote = catchAsync(async (req, res) => {
  const { pickupAddress, dropAddress, packageDetails, orderType, paymentType } = req.body;

  const { pickup, drop, result } = await buildQuote({
    pickupAddress,
    dropAddress,
    packageDetails,
    orderType,
    paymentType,
  });

  res.status(200).json({
    success: true,
    data: {
      pickupZone: { id: pickup.zone._id, name: pickup.zone.name },
      dropZone: { id: drop.zone._id, name: drop.zone.name },
      volumetricWeight: result.volumetricWeight,
      chargeableWeight: result.chargeableWeight,
      zoneRelation: result.zoneRelation,
      charge: result.charge,
    },
  });
});

// @route POST /api/orders  @access Private/Customer,Admin
// Customers create orders for themselves; admins may create on behalf of a
// customer by passing customerId.
const createOrder = catchAsync(async (req, res) => {
  const { pickupAddress, dropAddress, packageDetails, orderType, paymentType, customerId } = req.body;

  let customer = req.user;
  if (req.user.role === ROLES.ADMIN && customerId) {
    const foundCustomer = await User.findById(customerId);
    if (!foundCustomer || foundCustomer.role !== ROLES.CUSTOMER) {
      throw new ApiError(404, 'Customer not found');
    }
    customer = foundCustomer;
  } else if (req.user.role !== ROLES.CUSTOMER && req.user.role !== ROLES.ADMIN) {
    throw new ApiError(403, 'Only customers or admins can create orders');
  }

  const { pickup, drop, result } = await buildQuote({
    pickupAddress,
    dropAddress,
    packageDetails,
    orderType,
    paymentType,
  });

  const order = await Order.create({
    orderNumber: generateOrderNumber(),
    customer: customer._id,
    createdByAdmin: req.user.role === ROLES.ADMIN ? req.user._id : null,
    pickupAddress: { ...pickupAddress, area: pickup.area._id, zone: pickup.zone._id },
    dropAddress: { ...dropAddress, area: drop.area._id, zone: drop.zone._id },
    packageDetails: {
      ...packageDetails,
      volumetricWeight: result.volumetricWeight,
      chargeableWeight: result.chargeableWeight,
    },
    orderType,
    paymentType,
    charge: result.charge,
    status: ORDER_STATUS.PENDING,
    isConfirmed: req.user.role === ROLES.ADMIN, // admin-created orders are auto-confirmed
  });

  await TrackingHistory.create({
    order: order._id,
    status: ORDER_STATUS.PENDING,
    updatedBy: req.user._id,
    updatedByRole: req.user.role,
    notes: 'Order created',
  });

  const populatedOrder = await Order.findById(order._id).populate('customer', 'name email phone');
  await sendOrderCreatedEmail(populatedOrder);

  res.status(201).json({ success: true, data: { order: populatedOrder } });
});

// @route PATCH /api/orders/:id/confirm  @access Private/Customer
const confirmOrder = catchAsync(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');

  if (String(order.customer) !== String(req.user._id) && req.user.role !== ROLES.ADMIN) {
    throw new ApiError(403, 'You are not authorized to confirm this order');
  }

  if (order.isConfirmed) {
    throw new ApiError(400, 'Order is already confirmed');
  }

  order.isConfirmed = true;
  await order.save();

  res.status(200).json({ success: true, data: { order } });
});

// @route GET /api/orders  @access Private
// Customers see their own orders; agents see assigned orders; admins see all
// and can filter by status/zone/agent.
const getOrders = catchAsync(async (req, res) => {
  const filter = {};

  if (req.user.role === ROLES.CUSTOMER) {
    filter.customer = req.user._id;
  } else if (req.user.role === ROLES.AGENT) {
    filter.assignedAgent = req.user._id;
  }

  if (req.query.status) filter.status = req.query.status;
  if (req.query.zone) {
    filter.$or = [{ 'pickupAddress.zone': req.query.zone }, { 'dropAddress.zone': req.query.zone }];
  }
  if (req.query.agent && req.user.role === ROLES.ADMIN) filter.assignedAgent = req.query.agent;
  if (req.query.orderType) filter.orderType = req.query.orderType;
  if (req.query.paymentType) filter.paymentType = req.query.paymentType;

  const page = parseInt(req.query.page || '1', 10);
  const limit = parseInt(req.query.limit || '20', 10);

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('customer', 'name email phone')
      .populate('assignedAgent', 'name email phone')
      .populate('pickupAddress.zone', 'name code')
      .populate('dropAddress.zone', 'name code')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: { orders, pagination: { page, limit, total, pages: Math.ceil(total / limit) } },
  });
});

// @route GET /api/orders/:id  @access Private
const getOrderById = catchAsync(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('customer', 'name email phone')
    .populate('assignedAgent', 'name email phone')
    .populate('pickupAddress.zone', 'name code')
    .populate('dropAddress.zone', 'name code');

  if (!order) throw new ApiError(404, 'Order not found');

  const isOwner = String(order.customer._id) === String(req.user._id);
  const isAssignedAgent = order.assignedAgent && String(order.assignedAgent._id) === String(req.user._id);
  const isAdmin = req.user.role === ROLES.ADMIN;

  if (!isOwner && !isAssignedAgent && !isAdmin) {
    throw new ApiError(403, 'You are not authorized to view this order');
  }

  res.status(200).json({ success: true, data: { order } });
});

// @route GET /api/orders/:id/tracking  @access Private
const getOrderTracking = catchAsync(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');

  const isOwner = String(order.customer) === String(req.user._id);
  const isAssignedAgent = order.assignedAgent && String(order.assignedAgent) === String(req.user._id);
  const isAdmin = req.user.role === ROLES.ADMIN;

  if (!isOwner && !isAssignedAgent && !isAdmin) {
    throw new ApiError(403, 'You are not authorized to view this order tracking');
  }

  const history = await TrackingHistory.find({ order: order._id })
    .populate('updatedBy', 'name role')
    .sort({ createdAt: 1 });

  res.status(200).json({ success: true, data: { order, history } });
});

// @route PATCH /api/orders/:id/status  @access Private/Agent,Admin
const updateOrderStatus = catchAsync(async (req, res) => {
  const { status, notes } = req.body;
  const order = await Order.findById(req.params.id).populate('customer', 'name email');
  if (!order) throw new ApiError(404, 'Order not found');

  const isAssignedAgent = order.assignedAgent && String(order.assignedAgent) === String(req.user._id);
  const isAdmin = req.user.role === ROLES.ADMIN;

  if (!isAssignedAgent && !isAdmin) {
    throw new ApiError(403, 'Only the assigned agent or an admin can update this order status');
  }

  if (!Object.values(ORDER_STATUS).includes(status)) {
    throw new ApiError(400, `Invalid status value: ${status}`);
  }

  // Admins can override status to anything; agents must follow the allowed
  // state machine transitions.
  if (!isAdmin) {
    const allowed = ALLOWED_TRANSITIONS[order.status] || [];
    if (!allowed.includes(status)) {
      throw new ApiError(
        400,
        `Cannot transition order from '${order.status}' to '${status}'. Allowed: ${allowed.join(', ') || 'none'}`
      );
    }
  }

  order.status = status;
  if (status === ORDER_STATUS.DELIVERED) order.deliveredAt = new Date();
  if (status === ORDER_STATUS.FAILED) order.failureReason = notes || 'Delivery attempt failed';

  await order.save();

  await TrackingHistory.create({
    order: order._id,
    status,
    updatedBy: req.user._id,
    updatedByRole: req.user.role,
    notes: notes || '',
  });

  await sendOrderStatusEmail(order, status, notes);

  res.status(200).json({ success: true, data: { order } });
});

// @route PATCH /api/orders/:id/reschedule  @access Private/Customer,Admin
const rescheduleOrder = catchAsync(async (req, res) => {
  const { newDate } = req.body;
  const order = await Order.findById(req.params.id).populate('customer', 'name email');
  if (!order) throw new ApiError(404, 'Order not found');

  const isOwner = String(order.customer._id) === String(req.user._id);
  const isAdmin = req.user.role === ROLES.ADMIN;
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You are not authorized to reschedule this order');
  }

  if (order.status !== ORDER_STATUS.FAILED) {
    throw new ApiError(400, 'Only orders with a FAILED status can be rescheduled');
  }

  order.status = ORDER_STATUS.RESCHEDULED;
  order.rescheduledDate = new Date(newDate);
  order.assignedAgent = null; // require reassignment for the new attempt
  await order.save();

  await TrackingHistory.create({
    order: order._id,
    status: ORDER_STATUS.RESCHEDULED,
    updatedBy: req.user._id,
    updatedByRole: req.user.role,
    notes: `Rescheduled to ${new Date(newDate).toDateString()}`,
  });

  await sendRescheduledEmail(order, newDate);

  res.status(200).json({ success: true, data: { order } });
});

// @route PATCH /api/orders/:id/assign-agent  @access Private/Admin
const assignAgent = catchAsync(async (req, res) => {
  const { agentId } = req.body;

  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');

  const agent = await User.findOne({ _id: agentId, role: ROLES.AGENT });
  if (!agent) throw new ApiError(404, 'Delivery agent not found');
  if (!agent.isActive || !agent.isAvailable) {
    throw new ApiError(400, 'Selected agent is not currently available');
  }

  order.assignedAgent = agent._id;
  await order.save();

  await TrackingHistory.create({
    order: order._id,
    status: order.status,
    updatedBy: req.user._id,
    updatedByRole: req.user.role,
    notes: `Manually assigned to agent ${agent.name}`,
  });

  res.status(200).json({ success: true, data: { order } });
});

// @route PATCH /api/orders/:id/auto-assign  @access Private/Admin
const autoAssignOrder = catchAsync(async (req, res) => {
  const { strategy } = req.body; // optional: 'ZONE' | 'LOCATION'

  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');

  const agent = await autoAssignAgent(order, strategy);

  order.assignedAgent = agent._id;
  await order.save();

  await TrackingHistory.create({
    order: order._id,
    status: order.status,
    updatedBy: req.user._id,
    updatedByRole: req.user.role,
    notes: `Auto-assigned to agent ${agent.name} (strategy: ${strategy || process.env.AUTO_ASSIGN_STRATEGY || 'ZONE'})`,
  });

  res.status(200).json({ success: true, data: { order, agent: agent.toSafeObject() } });
});

// @route GET /api/orders/dashboard/stats  @access Private/Admin
const getDashboardStats = catchAsync(async (req, res) => {
  const [statusCounts, totalOrders, totalRevenue, activeAgents] = await Promise.all([
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.countDocuments(),
    Order.aggregate([
      { $match: { status: ORDER_STATUS.DELIVERED } },
      { $group: { _id: null, total: { $sum: '$charge.totalCharge' } } },
    ]),
    User.countDocuments({ role: ROLES.AGENT, isActive: true, isAvailable: true }),
  ]);

  const statusMap = Object.fromEntries(Object.values(ORDER_STATUS).map((s) => [s, 0]));
  statusCounts.forEach((s) => {
    statusMap[s._id] = s.count;
  });

  res.status(200).json({
    success: true,
    data: {
      totalOrders,
      statusBreakdown: statusMap,
      totalRevenueDelivered: totalRevenue[0]?.total || 0,
      availableAgents: activeAgents,
    },
  });
});

module.exports = {
  getQuote,
  createOrder,
  confirmOrder,
  getOrders,
  getOrderById,
  getOrderTracking,
  updateOrderStatus,
  rescheduleOrder,
  assignAgent,
  autoAssignOrder,
  getDashboardStats,
};
