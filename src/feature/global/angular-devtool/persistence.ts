import { createStorage } from '@/core/storage';
import { win } from '@/utils/dom/element';

import type { NetworkOverrideRule } from './network/rule';

export interface NgDevtoolPosition {
  x: number;
  y: number;
}

/** Viewport-size-independent form - what actually gets persisted, so a saved spot stays proportionally in the same place after a window resize or on a differently-sized screen next session. */
export interface RelativePosition {
  xPercent: number;
  yPercent: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

const store = createStorage({ namespace: 'mk-ngdt' });

export const currentViewport = (): ViewportSize => ({
  width: win.innerWidth,
  height: win.innerHeight,
});

export const toRelativePosition = (
  position: NgDevtoolPosition,
  viewport: ViewportSize,
): RelativePosition => ({
  xPercent: (position.x / viewport.width) * 100,
  yPercent: (position.y / viewport.height) * 100,
});

export const fromRelativePosition = (
  relative: RelativePosition,
  viewport: ViewportSize,
): NgDevtoolPosition => ({
  x: (relative.xPercent / 100) * viewport.width,
  y: (relative.yPercent / 100) * viewport.height,
});

export const loadPosition = async (
  key: string,
): Promise<NgDevtoolPosition | null> => {
  const relative = await store.get<RelativePosition | null>(key, null);
  return relative ? fromRelativePosition(relative, currentViewport()) : null;
};

export const savePosition = async (
  key: string,
  position: NgDevtoolPosition,
): Promise<void> => {
  await store.set(key, toRelativePosition(position, currentViewport()));
};

const NETWORK_RULES_KEY = 'networkRules';

export const loadNetworkRules = async (): Promise<NetworkOverrideRule[]> =>
  (await store.get<NetworkOverrideRule[]>(NETWORK_RULES_KEY, [])) ?? [];

export const saveNetworkRules = async (
  rules: NetworkOverrideRule[],
): Promise<void> => {
  await store.set(NETWORK_RULES_KEY, rules);
};
