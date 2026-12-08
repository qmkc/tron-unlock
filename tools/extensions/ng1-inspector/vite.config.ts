import manifest from './manifest.config.ts';
import pkg from './package.json' with { type: 'json' };

import { crx } from '@crxjs/vite-plugin';
import path from 'path';
import { defineConfig } from 'vite';
import zip from 'vite-plugin-zip-pack';

export default defineConfig({
  plugins: [
    crx({ manifest }),
    zip({
      outDir: 'release',
      outFileName: `${pkg.name}-${pkg.version}.zip`,
    }),
  ],
  publicDir: 'public',
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // Keeps `src/core/page-scripts.ts` helpers readable when `.toString()`'d and
    // injected into the inspected page — minified names there are just noise to
    // debug against. Repo root's own vite.config.ts makes the same trade-off.
    minify: false,
    rollupOptions: {
      input: {
        sidebar: 'src/sidebar/sidebar.html',
        scopePanel: 'src/scope-panel/scope-panel.html',
      },
    },
  },
  oxc: {
    jsx: {
      importSource: 'preact',
    },
  },
});
