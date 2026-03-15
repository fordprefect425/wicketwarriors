import { defineConfig } from 'vite';

export default defineConfig({
  base: '/wicketwarriors/',
  server: {
    port: 5173,
    host: true
  },
  build: {
    chunkSizeWarningLimit: 1500
  }
});
