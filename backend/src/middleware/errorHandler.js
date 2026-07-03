const ApiError = require('../utils/ApiError');

/* eslint-disable no-unused-vars */
const errorHandler = (err, req, res, next) => {
  let error = err;

  if (!(error instanceof ApiError)) {
    // Handle known Mongoose / JWT errors gracefully instead of leaking a 500.
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map((e) => ({
        field: e.path,
        message: e.message,
      }));
      error = new ApiError(400, 'Validation failed', errors);
    } else if (error.name === 'CastError') {
      error = new ApiError(400, `Invalid value for field '${error.path}'`);
    } else if (error.code === 11000) {
      const field = Object.keys(error.keyValue || {})[0] || 'field';
      error = new ApiError(409, `Duplicate value for '${field}', it must be unique`);
    } else {
      error = new ApiError(500, error.message || 'Internal server error');
    }
  }

  const response = {
    success: false,
    message: error.message,
    errors: error.errors || [],
  };

  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }

  res.status(error.statusCode || 500).json(response);
};

const notFound = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.originalUrl}`));
};

module.exports = { errorHandler, notFound };
