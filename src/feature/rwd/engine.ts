import type { BaseStateType, ConfigData, Feature, GroupFeature } from '@/core';
import { doc, injectStyle, toArray } from '@/utils';

import type { LayoutWidgetId } from './shared/widgets';
import type { ResponsivePageRule, ResponsiveVariant } from './types';

/**
 * Turns one declarative `ResponsivePageRule` into a real feature - adding
 * support for a new page/breakpoint is adding an entry to `rules.ts`, not
 * writing a new feature by hand.
 *
 * The i18n type params are `any` - rules are loaded from a plain array, not
 * written as individual literal `.append({...})` calls, so there's no
 * specific group-i18n literal type for TS to check `rule.id` against here
 * (same reason the registry itself stores features as `AnyFeature`).
 */
export const createResponsiveFeature = (
  rule: ResponsivePageRule,
): GroupFeature<string, BaseStateType, ConfigData, any, any> => ({
  id: rule.id,
  test: rule.route,
  onEnable() {
    const variant = rule.variants.find((v) => v.detect?.(doc) ?? true);
    if (!variant) return;

    const injectsCss = toArray(variant.css).map((css) => injectStyle(css));
    const cleanupApply = toArray(variant.apply).map((apply) => apply?.());

    return () => {
      injectsCss?.map?.((css) => css.remove());
      cleanupApply?.map?.((cleanup) => cleanup?.());
    };
  },
});

export const simpleRoute = (
  id: string,
  route: Feature['test'],
  optionsOrCss: (ResponsiveVariant | ResponsiveVariant[]) | string,
  layout?: LayoutWidgetId[],
): ResponsivePageRule => ({
  id,
  route,
  layout,
  variants: Array.isArray(optionsOrCss)
    ? optionsOrCss
    : [typeof optionsOrCss === 'string' ? { css: optionsOrCss } : optionsOrCss],
});
