const express = require('express');
const { register, login, logout, getMe, createUserByAdmin } = require('../controllers/auth.controller');
const { registerValidator, loginValidator } = require('../validators/auth.validator');
const validateRequest = require('../middleware/validateRequest');
const protect = require('../middleware/auth');
const restrictTo = require('../middleware/role');
const ROLES = require('../constants/roles');

const router = express.Router();

router.post('/register', registerValidator, validateRequest, register);
router.post('/login', loginValidator, validateRequest, login);
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);
router.post('/create-user', protect, restrictTo(ROLES.ADMIN), createUserByAdmin);

module.exports = router;
