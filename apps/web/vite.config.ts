import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Keeps the cache in the root node_modules so the workspace has no node_modules of its own.
  cacheDir: '../../node_modules/.vite/web',
  build: {
    // Emits every image as a file, so the Content-Security-Policy can keep img-src to 'self'.
    assetsInlineLimit: 0,
  },
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
