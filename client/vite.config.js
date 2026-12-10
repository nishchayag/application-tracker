import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Run tests in a fixed, non-UTC timezone (IST, UTC+5:30) so date logic is
// exercised against a real offset regardless of the machine running them.
process.env.TZ = 'Asia/Kolkata'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.js'],
  },
})
