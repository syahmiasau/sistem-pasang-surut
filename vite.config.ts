import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

// BASE_PATH ditetapkan oleh GitHub Actions (cth. "/sistem-pasang-surut/")
// supaya aplikasi berfungsi di GitHub Pages. Secara lokal ia "/".
export default defineConfig(() => {
  return {
    base: process.env.BASE_PATH || '/',
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
  };
});
