import type { Plugin } from 'vite';

const INLINE_HOT_CSS_RE = /\.(css|scss|sass)\?inline&hot(?:&.*)?$/;

export const inlineHotCssPlugin = (): Plugin => ({
  name: 'vite-plugin-inline-hot-css',
  enforce: 'post',
  apply: 'serve',

  // Vite's own built-in `vite:css-analysis` plugin unconditionally sets
  // `isSelfAccepting = false` for any module whose id matches `?inline`
  // (it assumes an inlined css module never hot-accepts - true for plain
  // `?inline`, not for ours). That reset happens on every re-transform,
  // including on file change, so it has to be undone here on every hot
  // update too, not just once at load.
  hotUpdate({ modules }) {
    for (const mod of modules) {
      if (mod.id && INLINE_HOT_CSS_RE.test(mod.id)) mod.isSelfAccepting = true;
    }
  },

  transform(code, id) {
    if (!INLINE_HOT_CSS_RE.test(id)) return null;

    return {
      code: `${code}
if (import.meta.hot) {
  import.meta.hot.accept((mod) => {
    const css = mod && mod.default;
    if (typeof css !== 'string') return;
    const listeners = import.meta.hot.data.__mkCssListeners;
    if (listeners) listeners.slice().forEach((fn) => fn(css));
  });
}
export const onCssHot = (fn) => {
  if (!import.meta.hot) return () => {};
  const data = import.meta.hot.data;
  const listeners = data.__mkCssListeners || (data.__mkCssListeners = []);
  listeners.push(fn);
  return () => {
    const i = listeners.indexOf(fn);
    if (i !== -1) listeners.splice(i, 1);
  };
};
`,
      map: null,
    };
  },
});
