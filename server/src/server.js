require('dotenv').config();

const mongoose = require('mongoose');
const app = require('./app');

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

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

  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

start();
