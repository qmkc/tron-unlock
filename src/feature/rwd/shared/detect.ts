import { injectStyle, toArray, waitElement } from '@/utils';
import type { HotCssModule } from '@/utils/dom/style';
import type { MaybeArray } from '@/utils/type';

/**
 * Gates a widget's css + mount logic behind "its anchor element actually
 * showed up on this page" - lets a layout widget run on every page (no
 * per-page opt-in list) while staying a no-op wherever the anchor never
 * appears. Only fits anchors that exist from render (header/sidebar
 * chrome); an anchor that only appears on user interaction (e.g. a modal)
 * needs a long-lived watch instead, since `waitElement` gives up after its
 * timeout.
 */
export const whenPresent =
  <T extends Element = Element>(
    selector: string,
    css?: MaybeArray<string | HotCssModule>,
    apply?: (el: T) => (() => void) | void,
  ) =>
  (): (() => void) => {
    const signal = new AbortController();
    let removeCss: Array<() => void> = [];
    let cleanupApply: (() => void) | void;

    waitElement<T>(selector, { signal: signal.signal })
      .then((el) => {
        removeCss = toArray(css).map((c) => injectStyle(c).remove);
        cleanupApply = apply?.(el);
      })
      .catch(() => {});

    return () => {
      signal.abort();
      removeCss.forEach((remove) => remove());
      cleanupApply?.();
    };
  };
