import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

// BASE_PATH ditetapkan oleh GitHub Actions (cth. "/sistem-pasang-surut/")
// supaya aplikasi berfungsi di GitHub Pages. Secara lokal ia "/".
const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'package.json'), 'utf8')) as {version: string};

/** Tulis version.json ke output build: aplikasi banding dengan versinya sendiri untuk kesan cache lama */
const versionFile: Plugin = {
  name: 'version-json',
  generateBundle() {
    this.emitFile({type: 'asset', fileName: 'version.json', source: JSON.stringify({version: pkg.version})});
  },
};

export default defineConfig(() => {
  return {
    base: process.env.BASE_PATH || '/',
    define: {__APP_VERSION__: JSON.stringify(pkg.version)},
    plugins: [react(), tailwindcss(), versionFile],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
  };
});
