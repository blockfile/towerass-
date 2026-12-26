import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// A second copy of the game can run beside the first: give it its own API_PORT and CLIENT_PORT.
const api = process.env.API_PORT ?? 4100;
const port = Number(process.env.CLIENT_PORT ?? 5180);
const proxy = { '/api': `http://localhost:${api}`, '/ws': { target: `ws://localhost:${api}`, ws: true } };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port, strictPort: true, proxy, fs: { allow: ['..'] } },
  preview: { port, strictPort: true, proxy },
  build: { chunkSizeWarningLimit: 1200 },
});
