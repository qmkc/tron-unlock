import type { Feature } from '@/core';
import type { HotCssModule } from '@/utils/dom/style';
import type { MaybeArray } from '@/utils/type';

import type { LayoutWidgetId } from './shared/widgets';

export interface ResponsiveVariant {
  /**
   * Detects whether this variant's markup is present on the current page -
   * variants are tried in order, the first one whose `detect` returns true
   * wins. Exists because different schools run different TronClass
   * versions, so "the same" page can have different markup.
   */
  detect?: (doc: Document) => boolean;
  /**
   * Pure CSS fix. Write real `@media` queries inside this string for
   * breakpoint-specific rules - no separate breakpoint mechanism needed.
   * Use the `$css` tagged-template prefix (see other features' `injectStyle`
   * calls) to get it minified at build time.
   *
   * Pass a plain string, or the whole `import * as mod from
   * '...scss?inline&hot'` module namespace for it to hot-swap on save
   * with zero extra wiring (`injectStyle` handles it generically).
   */
  css?: MaybeArray<string | HotCssModule>;
  /**
   * For fixes CSS can't express (moving nodes, measuring layout, etc).
   * Return a cleanup to undo it when the feature is disabled.
   */
  apply?: MaybeArray<() => () => void> | void;
}

export interface LayoutWidget extends ResponsiveVariant {
  /** Id this widget's rule registers under - see shared/widgets's `LAYOUT_WIDGET`. */
  id: LayoutWidgetId;
}

export interface ResponsivePageRule {
  /** Becomes the feature's leaf id (`rwd.pages.<id>`). */
  id: string;
  /** Reuses `Feature['test']` - RegExp/function/boolean against the route. */
  route: Feature['test'];
  /** Candidate implementations for different school/version markup. */
  variants: ResponsiveVariant[];
  /**
   * Ids (from shared/widgets's `LAYOUT_WIDGET`) of shared layout widgets
   * this page includes. A widget derives its own route from "which pages
   * declared it" (see pages/index.ts's `routesUsingLayout`) instead of
   * each widget hand-maintaining a duplicate of the same page list.
   */
  layout?: LayoutWidgetId[];
}
