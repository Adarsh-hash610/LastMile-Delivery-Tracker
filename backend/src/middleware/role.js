const ApiError = require('../utils/ApiError');

/**
 * Restricts a route to one or more roles. Must run after `protect`.
 * Usage: router.get('/admin-only', protect, restrictTo('ADMIN'), handler)
 */
const restrictTo = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Not authorized'));
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(new ApiError(403, `Role '${req.user.role}' is not permitted to perform this action`));
  }
  next();
};

module.exports = restrictTo;
