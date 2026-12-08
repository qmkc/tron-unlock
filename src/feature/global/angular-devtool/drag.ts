import { skipHookFunc } from '@/hook';
import { clamp } from '@/utils';
import { win } from '@/utils/dom/element';

import {
  currentViewport,
  fromRelativePosition,
  loadPosition,
  type NgDevtoolPosition,
  savePosition,
  toRelativePosition,
  type ViewportSize,
} from './persistence';

import type { CSSProperties } from 'preact';
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';

const DRAG_THRESHOLD = 5;

interface DragState {
  startX: number;
  startY: number;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
  moved: number;
}

export type DraggableStyle = CSSProperties;

export interface UseDraggableResult {
  /** `undefined` until a position is loaded/dragged - lets the element's own CSS (e.g. `right`/`bottom`) provide the first-ever default. */
  style: DraggableStyle | undefined;
  onPointerDown: (e: PointerEvent) => void;
  dragging: boolean;
}

/**
 * Free-drag + persisted position for a `position: fixed` element.
 * `onClick` fires when a pointer down/up pair didn't move past the drag
 * threshold - pass the element's intended click behavior there instead of
 * a plain `onClick` prop, since real `click` events get unreliable once
 * the element is also carrying pointer capture for dragging.
 */
export const useDraggable = (
  storageKey: string,
  onClick?: () => void,
): UseDraggableResult => {
  const [position, setPosition] = useState<NgDevtoolPosition | null>(null);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<DragState | null>(null);
  // The viewport size `position` is currently expressed in pixels against -
  // reprojected (not just clamped) on resize so a saved spot stays
  // proportionally in the same place rather than drifting to an edge.
  const viewportRef = useRef<ViewportSize>(currentViewport());

  useEffect(() => {
    let cancelled = false;
    loadPosition(storageKey).then((pos) => {
      if (cancelled || !pos) return;
      viewportRef.current = currentViewport();
      setPosition(pos);
    });
    return () => {
      cancelled = true;
    };
  }, [storageKey]);

  useEffect(() => {
    const onResize = skipHookFunc(() => {
      const nextViewport = currentViewport();
      setPosition((pos) => {
        if (!pos) return pos;
        const relative = toRelativePosition(pos, viewportRef.current);
        return fromRelativePosition(relative, nextViewport);
      });
      viewportRef.current = nextViewport;
    });
    win.addEventListener('resize', onResize);
    return () => win.removeEventListener('resize', onResize);
  }, []);

  const onPointerDown = useCallback((e: PointerEvent) => {
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const rect = el.getBoundingClientRect();

    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      width: rect.width,
      height: rect.height,
      moved: 0,
    };
    setDragging(true);
  }, []);

  useEffect(() => {
    if (!dragging) return;

    const onMove = skipHookFunc((e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;

      drag.moved = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
      setPosition({
        x: clamp(
          e.clientX - drag.offsetX,
          0,
          Math.max(0, win.innerWidth - drag.width),
        ),
        y: clamp(
          e.clientY - drag.offsetY,
          0,
          Math.max(0, win.innerHeight - drag.height),
        ),
      });
    });

    const finish = skipHookFunc(() => {
      const drag = dragRef.current;
      dragRef.current = null;
      setDragging(false);
      if (!drag) return;

      if (drag.moved < DRAG_THRESHOLD) {
        onClick?.();
        return;
      }

      setPosition((pos) => {
        if (pos) void savePosition(storageKey, pos);
        return pos;
      });
    });

    win.addEventListener('pointermove', onMove);
    win.addEventListener('pointerup', finish);
    win.addEventListener('pointercancel', finish);
    return () => {
      win.removeEventListener('pointermove', onMove);
      win.removeEventListener('pointerup', finish);
      win.removeEventListener('pointercancel', finish);
    };
  }, [dragging, storageKey, onClick]);

  return {
    style: position
      ? {
          left: `${position.x}px`,
          top: `${position.y}px`,
          right: 'auto',
          bottom: 'auto',
        }
      : undefined,
    onPointerDown,
    dragging,
  };
};
