const jwt = require('jsonwebtoken');
const catchAsync = require('../utils/catchAsync');
const ApiError = require('../utils/ApiError');
const User = require('../models/User');

/**
 * Verifies the JWT (from Authorization header or httpOnly cookie),
 * loads the user, and attaches it to req.user.
 */
const protect = catchAsync(async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    throw new ApiError(401, 'Not authorized, no token provided');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    throw new ApiError(401, 'Not authorized, invalid or expired token');
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new ApiError(401, 'Not authorized, user no longer exists');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'This account has been deactivated');
  }

  // Reject tokens issued before the user's most recent logout (or password
  // change). This is what makes logout actually invalidate old tokens
  // instead of merely clearing a cookie — without it, any previously
  // issued JWT for ANY user stays valid until it naturally expires.
  if (decoded.tokenVersion !== user.tokenVersion) {
    throw new ApiError(401, 'Session expired, please log in again');
  }

  req.user = user;
  next();
});

module.exports = protect;
