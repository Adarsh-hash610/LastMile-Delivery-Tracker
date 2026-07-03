const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const User = require('../models/User');
const ROLES = require('../constants/roles');

// @route GET /api/admin/customers  @access Private/Admin
const getAllCustomers = catchAsync(async (req, res) => {
  const customers = await User.find({ role: ROLES.CUSTOMER }).sort({ createdAt: -1 });
  res.status(200).json({ success: true, data: { customers } });
});

// @route GET /api/admin/users  @access Private/Admin
const getAllUsers = catchAsync(async (req, res) => {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;

  const users = await User.find(filter).sort({ createdAt: -1 });
  res.status(200).json({ success: true, data: { users } });
});

// @route PATCH /api/admin/users/:id/status  @access Private/Admin
const toggleUserActive = catchAsync(async (req, res) => {
  const { isActive } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');

  user.isActive = !!isActive;
  await user.save();

  res.status(200).json({ success: true, data: { user: user.toSafeObject() } });
});

module.exports = { getAllCustomers, getAllUsers, toggleUserActive };
