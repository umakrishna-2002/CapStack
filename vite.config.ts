import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'capstack-static-data',
        configureServer(server) {
          const allowedFiles = new Set([
            'articles.json',
            'sync-status.json',
            'capex-metrics.json',
          ]);
          server.middlewares.use('/data', (req, res, next) => {
            if (req.method !== 'GET' && req.method !== 'HEAD') {
              next();
              return;
            }
            const cleanName = (req.url || '').split('?')[0].replace(/^\/+/, '');
            if (!allowedFiles.has(cleanName)) {
              next();
              return;
            }
            const filePath = path.resolve(__dirname, 'data', cleanName);
            if (!fs.existsSync(filePath)) {
              next();
              return;
            }
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            fs.createReadStream(filePath).pipe(res);
          });
        },
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcDataDir = path.resolve(__dirname, 'data');
          const distDataDir = path.resolve(distDir, 'data');
          if (!fs.existsSync(distDir) || !fs.existsSync(srcDataDir)) {
            return;
          }
          fs.mkdirSync(distDataDir, {recursive: true});
          for (const fileName of [
            'articles.json',
            'sync-status.json',
            'capex-metrics.json',
          ]) {
            const srcFile = path.resolve(srcDataDir, fileName);
            if (fs.existsSync(srcFile)) {
              fs.copyFileSync(srcFile, path.resolve(distDataDir, fileName));
            }
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
