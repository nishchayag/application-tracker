const express = require('express');
const cors = require('cors');
const { corsOptions } = require('./config/cors');
const errorHandler = require('./middleware/errorHandler');
const applicationsRouter = require('./routes/applications');

/**
 * Builds and returns the Express application.
 *
 * No database connection or server.listen() happens here, so tests can import
 * the app directly and exercise it with supertest.
 */
function createApp() {
  const app = express();

  app.use(cors(corsOptions()));
  app.use(express.json());

  app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/applications', applicationsRouter);

  // 404 handler for unknown routes: forward a 404 error to the error handler.
  app.use((req, res, next) => {
    const err = new Error(`Not Found: ${req.method} ${req.originalUrl}`);
    err.status = 404;
    next(err);
  });

  // Central error-handling middleware (must be last).
  app.use(errorHandler);

  return app;
}

module.exports = createApp();
module.exports.createApp = createApp;
