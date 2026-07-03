const express = require('express');
const { getAllCustomers, getAllUsers, toggleUserActive } = require('../controllers/admin.controller');
const protect = require('../middleware/auth');
const restrictTo = require('../middleware/role');
const ROLES = require('../constants/roles');

const router = express.Router();

router.use(protect, restrictTo(ROLES.ADMIN));

router.get('/customers', getAllCustomers);
router.get('/users', getAllUsers);
router.patch('/users/:id/status', toggleUserActive);

module.exports = router;
