// Origins the API accepts browser requests from.
//
// CLIENT_ORIGIN is a comma-separated list, e.g.
//   CLIENT_ORIGIN=https://app-tracker.vercel.app,https://staging.example.com
// When unset, the Vite dev server's origins are allowed.
const DEV_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173'];

function allowedOrigins(env = process.env) {
  const configured = (env.CLIENT_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, '')) // tolerate a trailing slash
    .filter(Boolean);
  return configured.length > 0 ? configured : DEV_ORIGINS;
}

function corsOptions(env = process.env) {
  return { origin: allowedOrigins(env) };
}

module.exports = { allowedOrigins, corsOptions, DEV_ORIGINS };
