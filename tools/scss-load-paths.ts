import { fileURLToPath } from 'url';

// Shared by all three vite configs so `@use` can resolve bare specifiers
// (e.g. `index`, `tokens`, `components/menu-open`) without relative `../`
// chains, and so the three build targets can't drift out of sync.
export const scssLoadPaths = [
  fileURLToPath(new URL('../src/feature/rwd/shared', import.meta.url)),
];
