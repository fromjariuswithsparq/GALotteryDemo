import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Only VITE_-prefixed env vars are ever exposed to the browser bundle.
// Keep secrets (ATLASSIAN_*, etc.) unprefixed so they stay server-side.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    // Vitest is for pure-logic units only (AD-8); Playwright owns tests/**.
    include: ['src/**/*.test.{js,jsx}', 'server/**/*.test.js'],
  },
});
