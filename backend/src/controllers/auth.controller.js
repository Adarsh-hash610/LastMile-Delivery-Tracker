const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const User = require('../models/User');
const ROLES = require('../constants/roles');
const { generateToken, setTokenCookie } = require('../utils/generateToken');

// @route POST /api/auth/register
// @access Public (registers as CUSTOMER only; ADMIN/AGENT accounts are created by an admin)
const register = catchAsync(async (req, res) => {
  const { name, email, password, phone, address } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = await User.create({
    name,
    email,
    password,
    phone,
    address,
    role: ROLES.CUSTOMER,
  });

  const token = generateToken({ id: user._id, role: user.role, tokenVersion: user.tokenVersion });
  setTokenCookie(res, token);

  res.status(201).json({
    success: true,
    message: 'Registration successful',
    data: { user: user.toSafeObject(), token },
  });
});

// @route POST /api/auth/login
// @access Public
const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'This account has been deactivated. Contact admin.');
  }

  const token = generateToken({ id: user._id, role: user.role, tokenVersion: user.tokenVersion });
  setTokenCookie(res, token);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: { user: user.toSafeObject(), token },
  });
});

// @route POST /api/auth/logout
// @access Private
// Increments the CALLING user's tokenVersion (req.user is resolved from the
// token that authenticated this request), which immediately invalidates
// every token previously issued to that specific user -- not just the
// cookie on this browser. A request authenticated with a different user's
// token can only ever invalidate that other user's own sessions, never
// someone else's.
const logout = catchAsync(async (req, res) => {
  req.user.tokenVersion += 1;
  await req.user.save();

  res.clearCookie('token');
  res.status(200).json({ success: true, message: 'Logged out successfully' });
});

// @route GET /api/auth/me
// @access Private
const getMe = catchAsync(async (req, res) => {
  res.status(200).json({ success: true, data: { user: req.user.toSafeObject() } });
});

// @route POST /api/auth/create-user  (Admin creates AGENT or ADMIN accounts)
// @access Private/Admin
const createUserByAdmin = catchAsync(async (req, res) => {
  const { name, email, password, phone, role, assignedZone } = req.body;

  if (!Object.values(ROLES).includes(role)) {
    throw new ApiError(400, `role must be one of: ${Object.values(ROLES).join(', ')}`);
  }

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = await User.create({
    name,
    email,
    password,
    phone,
    role,
    assignedZone: role === ROLES.AGENT ? assignedZone : undefined,
  });

  res.status(201).json({ success: true, data: { user: user.toSafeObject() } });
});

module.exports = { register, login, logout, getMe, createUserByAdmin };
