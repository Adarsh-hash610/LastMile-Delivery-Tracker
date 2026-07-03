// Wraps async route handlers so thrown/rejected errors are forwarded to Express's error middleware.
const catchAsync = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = catchAsync;
