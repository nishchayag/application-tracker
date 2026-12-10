const mongoose = require('mongoose');

/**
 * Returns middleware that validates req[source] against a zod schema.
 *
 * On failure: 400 { error: "Validation failed", details: [{ field, message }] }.
 * On success: the parsed value replaces req[source] (so coercions and defaults
 * are applied downstream) and the request continues.
 */
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return res.status(400).json({ error: 'Validation failed', details });
    }

    req[source] = result.data;
    return next();
  };
}

/**
 * Rejects a request whose :id param is not a valid Mongo ObjectId, with 400.
 */
function validateObjectId(req, res, next) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }
  return next();
}

module.exports = { validate, validateObjectId };
