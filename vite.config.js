import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // GitHub Pages menyajikan project site di sub-path (/DinaBecik/).
  // VITE_BASE diisi oleh workflow deploy; pengembangan lokal tetap '/'.
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  server: {
    port: 5173,
    open: false,
  },
  test: {
    environment: 'node',
    include: ['src/tests/**/*.test.js'],
  },
});
