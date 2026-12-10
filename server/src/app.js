const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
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

  // Behind Render's (or any) reverse proxy, trust the first hop so req.ip and
  // req.protocol reflect the real client rather than the proxy.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Concise request logging for local development only.
  if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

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
