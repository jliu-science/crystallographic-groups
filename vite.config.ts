import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ command }) => ({
  plugins: [
    react(),
    tailwindcss(),
    // In dev mode (`npm run dev`), serve `dev.html` at `/` since root `index.html` is the standalone build
    {
      name: 'serve-dev-html',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === '/' || req.url === '/index.html') {
            const devHtml = fs.readFileSync(path.resolve(rootDir, 'dev.html'), 'utf-8');
            server.transformIndexHtml('/dev.html', devHtml).then((html) => {
              res.statusCode = 200;
              res.setHeader('Content-Type', 'text/html; charset=utf-8');
              res.end(html);
            }).catch(next);
            return;
          }
          next();
        });
      },
    },
  ],
  define:
    command === 'build'
      ? {
          'process.env.NODE_ENV': JSON.stringify('production'),
        }
      : undefined,
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    cssCodeSplit: false,
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 5000,
    rollupOptions: {
      input: path.resolve(rootDir, 'src/main.tsx'),
      output: {
        format: 'iife',
        name: 'IUCrCrystallographySimulator',
        entryFileNames: 'bundle.js',
        assetFileNames: 'bundle.[ext]',
        inlineDynamicImports: true,
      },
    },
  },
}));
