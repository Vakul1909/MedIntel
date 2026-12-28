import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      // In development the React app calls /api/... and Vite forwards it to Express.
      proxy: { '/api': { target: env.VITE_API_PROXY || 'http://localhost:5050', changeOrigin: true } },
    },
    preview: {
      port: 4173,
      proxy: { '/api': { target: env.VITE_API_PROXY || 'http://localhost:5050', changeOrigin: true } },
    },
  };
});
