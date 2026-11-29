// import { MK_BASE_CLASS } from '@/constants';

import { MK_BASE_CLASS } from '@/constants';

import type { ComponentChild } from 'preact';
import { render } from 'preact/compat';

const globalScope = globalThis as typeof globalThis & {
  unsafeWindow?: typeof globalThis;
  window?: typeof globalThis;
  document?: Document;
};

export const win =
  globalScope.unsafeWindow ?? globalScope.window ?? globalScope;
export type WinType = typeof win;

export const doc =
  (win as typeof globalThis & { document?: Document }).document ??
  globalScope.document;

export const body = doc?.body;

export const createElement = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
): HTMLElementTagNameMap[K] => {
  const el = doc.createElement(tag);
  el.classList.add(MK_BASE_CLASS);
  return el;
};

export const createStyle = (css: string) => {
  const style = createElement('style');
  style.textContent = css;
  return style;
};

export interface MountResult {
  unmount: () => void;
  container: HTMLElement;
  containerParent: HTMLElement;
}

export const mount = (
  vnode: ComponentChild,
  root: HTMLElement,
): MountResult => {
  const container = createElement('div');
  container.style.display = 'contents';
  root.appendChild(container);

  render(vnode, container);

  return {
    unmount: () => {
      render(null, container);
      container.remove();
    },
    container,
    containerParent: root,
  };
};

export const waitElement = <T extends Element = Element>(
  selector: string,
  options: {
    root?: ParentNode | null;
    timeout?: number;
    signal?: AbortSignal;
  } = {},
): Promise<T> => {
  const { root = doc, timeout = 60_000, signal } = options;

  return new Promise<T>((resolve, reject) => {
    if (!root) {
      reject(new Error('waitElement: no document/root available'));
      return;
    }

    // Already present?
    const existing = root.querySelector<T>(selector);
    if (existing) {
      resolve(existing);
      return;
    }

    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    const cleanup = () => {
      observer.disconnect();
      if (timeoutId !== undefined) clearTimeout(timeoutId);
      signal?.removeEventListener('abort', onAbort);
    };

    const onAbort = () => {
      cleanup();
      reject(new Error(`waitElement: aborted while waiting for "${selector}"`));
    };

    const observer = new MutationObserver(() => {
      const el = root.querySelector<T>(selector);
      if (el) {
        cleanup();
        resolve(el);
      }
    });

    observer.observe(
      // MutationObserver needs a Node; ParentNode covers Document/Element/DocumentFragment
      root as unknown as Node,
      { childList: true, subtree: true },
    );

    if (timeout > 0) {
      timeoutId = setTimeout(() => {
        cleanup();
        reject(new Error(`waitElement: timed out waiting for "${selector}"`));
      }, timeout);
    }

    if (signal) {
      if (signal.aborted) {
        onAbort();
        return;
      }
      signal.addEventListener('abort', onAbort);
    }
  });
};
