require('dotenv').config();

const mongoose = require('mongoose');
const app = require('./app');

const PORT = Number(process.env.PORT) || 5000;
const { MONGODB_URI } = process.env;

async function start() {
  if (!MONGODB_URI) {
    console.error('Missing MONGODB_URI. Set it in server/.env (see .env.example).');
    process.exit(1);
  }

  if (process.env.NODE_ENV === 'production' && !process.env.CLIENT_ORIGIN) {
    console.warn(
      'CLIENT_ORIGIN is not set: only localhost origins are allowed by CORS, ' +
        'so the deployed client will be blocked.',
    );
  }

  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }

  const server = app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });

  server.on('error', (err) => {
    console.error('HTTP server error:', err.message); // e.g. EADDRINUSE
    process.exit(1);
  });

  // Hosts like Render send SIGTERM on redeploy: finish in-flight requests,
  // then close the DB connection before exiting.
  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
