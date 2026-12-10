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

  // Map Mongoose validation errors to a 400 with field-level details.
  if (err.name === 'ValidationError' && err.errors) {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(400).json({ error: 'Validation failed', details });
  }

  // Map Mongoose cast errors (e.g. a bad type for a field) to a 400.
  if (err.name === 'CastError') {
    return res
      .status(400)
      .json({ error: `Invalid value for ${err.path}` });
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
