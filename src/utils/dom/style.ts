import { createStyle, doc } from './element';
import { isScriptManager } from '../base';

export const injectStyle = (
  css: string,
  options: { id?: string; nonce?: string; target?: ParentNode } = {},
): { style: HTMLStyleElement; remove: () => void } => {
  const { id, nonce, target = doc.head } = options;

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

  const style = isScriptManager() ? GM_addStyle(css) : createStyle(css);

  if (id) style.id = id;
  if (nonce) style.setAttribute('nonce', nonce);
  target.appendChild(style);

  const remove = () => {
    style?.remove?.();
  };

  return { style, remove };
};
