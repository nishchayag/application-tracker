import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Run tests in a fixed, non-UTC timezone (IST, UTC+5:30) so date logic is
// exercised against a real offset regardless of the machine running them.
process.env.TZ = 'Asia/Kolkata'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // In development the client calls same-origin /api and /health; Vite
    // forwards them to the Express server, so no CORS setup is needed locally.
    // Override the target with API_PROXY_TARGET if the server runs elsewhere.
    proxy: {
      '/api': process.env.API_PROXY_TARGET || 'http://localhost:5000',
      '/health': process.env.API_PROXY_TARGET || 'http://localhost:5000',
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.js'],
  },
})
