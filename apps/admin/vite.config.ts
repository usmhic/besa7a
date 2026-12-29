import { defineConfig } from 'vite';

export default defineConfig({
  // The API serves it from this address, next to the app.
  base: '/admin/',
  server: { port: 5174, proxy: { '/v1': 'http://localhost:4000' } },
});
