/**
 * Wraps an async route handler so any thrown error (or rejected promise) is
 * forwarded to Express's error-handling middleware via next().
 */
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = asyncHandler;
