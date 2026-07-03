const express = require('express');
const {
  getAssignedOrders,
  updateAvailability,
  updateLocation,
  getAllAgents,
} = require('../controllers/agent.controller');
const protect = require('../middleware/auth');
const restrictTo = require('../middleware/role');
const ROLES = require('../constants/roles');

const router = express.Router();

router.use(protect);

router.get('/', restrictTo(ROLES.ADMIN), getAllAgents);
router.get('/orders', restrictTo(ROLES.AGENT), getAssignedOrders);
router.patch('/availability', restrictTo(ROLES.AGENT), updateAvailability);
router.patch('/location', restrictTo(ROLES.AGENT), updateLocation);

module.exports = router;
