import { createStyle, doc } from './element';
import { isScriptManager } from '../base';

/**
 * Shape of a `?inline&hot` import (see tools/plugin/inline-hot-css.ts).
 * `onCssHot` is optional because the plugin that adds it is `apply:
 * 'serve'`-only - a production build's module genuinely has no such
 * export, not just a no-op one (keeps release bundles free of this
 * dev-only glue entirely).
 */
export interface HotCssModule {
  default: string;
  /** Registers `fn` to run with the fresh css on every hot update; returns an unsubscribe. */
  onCssHot?: (fn: (css: string) => void) => () => void;
}

export const injectStyle = (
  css: string | HotCssModule,
  options: { id?: string; nonce?: string; target?: ParentNode } = {},
): { style: HTMLStyleElement; remove: () => void } => {
  const { id, nonce, target = doc.head } = options;
  const cssText = typeof css === 'string' ? css : css.default;

  if (id) {
    const existing = target.querySelector<HTMLStyleElement>(`#${id}`);
    if (existing) {
      return {
        style: existing,
        remove: () => {
          existing.remove();
        },
      };
    }
  }

  const style = isScriptManager() ? GM_addStyle(cssText) : createStyle(cssText);

  if (id) style.id = id;
  if (nonce) style.setAttribute('nonce', nonce);
  target.appendChild(style);

  const remove = import.meta.env.DEV
    ? ((fun) => () => {
        style?.remove?.();
        fun?.();
      })(
        typeof css !== 'string'
          ? css.onCssHot?.((newCss) => (style.textContent = newCss))
          : undefined,
      )
    : () => {
        style?.remove?.();
      };

  return { style, remove };
};
