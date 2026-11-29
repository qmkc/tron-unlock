import type { Feature } from '@/core';
import type { MaybeArray } from '@/utils/type';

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
   */
  css?: string | string[];
  /**
   * For fixes CSS can't express (moving nodes, measuring layout, etc).
   * Return a cleanup to undo it when the feature is disabled.
   */
  apply?: MaybeArray<() => () => void> | void;
}

export interface ResponsivePageRule {
  /** Becomes the feature's leaf id (`rwd.pages.<id>`). */
  id: string;
  /** Reuses `Feature['test']` - RegExp/function/boolean against the route. */
  route: Feature['test'];
  /** Candidate implementations for different school/version markup. */
  variants: ResponsiveVariant[];
}
