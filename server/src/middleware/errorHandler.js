/**
 * Central error-handling middleware.
 *
 * Responds with { error, details } and the error's status code (default 500).
 * - Mongoose validation / cast errors and malformed JSON bodies become 400s.
 * - Unexpected (5xx) errors are logged server-side. In production their
 *   message is replaced with a generic one and no stack is sent, so internals
 *   (driver errors, file paths) never reach clients.
 */
function errorHandler(err, req, res, next) {
  // Delegate to Express's default handler if the response has already started.
  if (res.headersSent) {
    return next(err);
  }

  const isProduction = process.env.NODE_ENV === 'production';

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
    return res.status(400).json({ error: `Invalid value for ${err.path}` });
  }

  // express.json() could not parse the request body.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON in request body' });
  }

  const statusCode = err.status || err.statusCode || 500;
  const isServerError = statusCode >= 500;

  if (isServerError && process.env.NODE_ENV !== 'test') {
    console.error(err);
  }

  const body = {
    error: isServerError && isProduction ? 'Internal Server Error' : err.message || 'Error',
  };

  if (err.details !== undefined) {
    body.details = err.details;
  } else if (!isProduction) {
    body.details = err.stack;
  }

  return res.status(statusCode).json(body);
}

module.exports = errorHandler;
