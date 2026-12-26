import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const proxy = { '/api': 'http://localhost:4100', '/ws': { target: 'ws://localhost:4100', ws: true } };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5180, strictPort: true, proxy, fs: { allow: ['..'] } },
  preview: { port: 5180, strictPort: true, proxy },
  build: { chunkSizeWarningLimit: 1200 },
});
