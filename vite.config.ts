import manifest from './manifest.config.ts';
import pkg from './package.json' with { type: 'json' };
import { inlineHotCssPlugin } from './tools/plugin/inline-hot-css.ts';
import {
  minifyCssHtmlPlugin,
  minifyImportedRawCssPlugin,
} from './tools/plugin/minify-css-html.ts';
import { scssLoadPaths } from './tools/scss-load-paths.ts';

import { crx } from '@crxjs/vite-plugin';
import path from 'path';
import { defineConfig } from 'vite';
import zip from 'vite-plugin-zip-pack';

// Chrome extension build: multiple entries (main.ts, relay.ts,
// background.ts, panel) that share chunked code via ES module imports. For
// the single-file Tampermonkey userscript build, see vite.config.userscript.ts.
export default defineConfig({
  plugins: [
    minifyCssHtmlPlugin(),
    minifyImportedRawCssPlugin(),
    inlineHotCssPlugin(),
    crx({ manifest }),
    zip({
      outDir: 'release',
      outFileName: `crx-${pkg.name || 'unknown'}-${pkg.version || '0.0.0'}.zip`,
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      '@@': path.resolve(import.meta.dirname, 'extension'),
    },
  },
  build: {
    minify: false,
  },
  css: {
    preprocessorOptions: {
      scss: { loadPaths: scssLoadPaths },
    },
  },
  oxc: {
    jsx: {
      importSource: 'preact',
    },
  },
});
