/**
 * Central error-handling middleware.
 *
 * Responds with { error, details } and the error's status code (default 500).
 * The stack trace is included in `details` only outside production, so it is
 * never leaked to clients in a production deployment.
 */
function errorHandler(err, req, res, next) {
  // Delegate to Express's default handler if the response has already started.
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.status || err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  const body = { error: message };

  const details = err.details;
  if (process.env.NODE_ENV !== 'production') {
    body.details = details !== undefined ? details : err.stack;
  } else if (details !== undefined) {
    body.details = details;
  }

  res.status(statusCode).json(body);
}

module.exports = errorHandler;
