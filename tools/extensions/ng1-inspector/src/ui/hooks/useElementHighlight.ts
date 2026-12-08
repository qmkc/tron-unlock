import { evalInInspectedWindow } from '@/core/inspected-eval';
import {
  expressionForClearHighlight,
  expressionForHighlightElement,
} from '@/core/page-scripts';

import { useCallback, useEffect, useRef } from 'preact/hooks';

const HOVER_DELAY_MS = 120;

/** Chrome-Elements-panel-style "highlight on hover" for any scope id — used by the
 * breadcrumb, its sibling menu, and the scope tree. Delayed by a short "hover intent" window
 * because the underlying page-side lookup is a full DOM scan; firing it on every row the
 * pointer merely passes over while moving to a destination would be wasted work. */
export function useElementHighlight() {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPending = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const onHoverStart = useCallback(
    (scopeId: number) => {
      clearPending();
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        evalInInspectedWindow(expressionForHighlightElement(scopeId)).catch(
          () => {
            // Best-effort preview — a failed highlight call isn't worth surfacing as an error.
          },
        );
      }, HOVER_DELAY_MS);
    },
    [clearPending],
  );

  const onHoverEnd = useCallback(() => {
    clearPending();
    evalInInspectedWindow(expressionForClearHighlight()).catch(() => {});
  }, [clearPending]);

  // Leaving the panel/unmounting shouldn't leave a stuck highlight on the inspected page.
  useEffect(() => {
    return () => {
      clearPending();
      evalInInspectedWindow(expressionForClearHighlight()).catch(() => {});
    };
  }, [clearPending]);

  return { onHoverStart, onHoverEnd };
}
