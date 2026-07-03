const express = require('express');
const {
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
} = require('../controllers/order.controller');
const {
  createOrderValidator,
  updateStatusValidator,
  rescheduleValidator,
  assignAgentValidator,
} = require('../validators/order.validator');
const validateRequest = require('../middleware/validateRequest');
const protect = require('../middleware/auth');
const restrictTo = require('../middleware/role');
const ROLES = require('../constants/roles');

const router = express.Router();

router.use(protect);

router.get('/dashboard/stats', restrictTo(ROLES.ADMIN), getDashboardStats);

router.post('/quote', restrictTo(ROLES.CUSTOMER, ROLES.ADMIN), createOrderValidator, validateRequest, getQuote);
router.post('/', restrictTo(ROLES.CUSTOMER, ROLES.ADMIN), createOrderValidator, validateRequest, createOrder);

router.get('/', getOrders);
router.get('/:id', getOrderById);
router.get('/:id/tracking', getOrderTracking);

router.patch('/:id/confirm', restrictTo(ROLES.CUSTOMER, ROLES.ADMIN), confirmOrder);
router.patch(
  '/:id/status',
  restrictTo(ROLES.AGENT, ROLES.ADMIN),
  updateStatusValidator,
  validateRequest,
  updateOrderStatus
);
router.patch(
  '/:id/reschedule',
  restrictTo(ROLES.CUSTOMER, ROLES.ADMIN),
  rescheduleValidator,
  validateRequest,
  rescheduleOrder
);
router.patch(
  '/:id/assign-agent',
  restrictTo(ROLES.ADMIN),
  assignAgentValidator,
  validateRequest,
  assignAgent
);
router.patch('/:id/auto-assign', restrictTo(ROLES.ADMIN), autoAssignOrder);

module.exports = router;
