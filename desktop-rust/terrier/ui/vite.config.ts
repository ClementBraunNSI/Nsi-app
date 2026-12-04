import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const root = path.dirname(fileURLToPath(import.meta.url));

// Interface de Terrier : servie par Vite en développement (port 1423), embarquée dans terrier/ui/dist ensuite.
export default defineConfig({
  root,
  plugins: [react()],
  clearScreen: false,
  server: { port: 1423, strictPort: true, host: '127.0.0.1' },
  build: { outDir: path.join(root, 'dist'), emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 6000 },
  worker: { format: 'es' },
  // Configuration PostCSS vide et explicite : sans elle, Vite remonte jusqu'à celle du site (Tailwind).
  css: { postcss: { plugins: [] } },
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
});
