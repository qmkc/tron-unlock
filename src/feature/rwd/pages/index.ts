import { userPageRules } from './user';
import type { LayoutWidgetId } from '../shared/widgets';
import type { ResponsivePageRule } from '../types';

/**
 * One entry per page folder under pages/ - there are a lot of pages to
 * cover, so each gets its own folder (rule + any .scss variant files)
 * instead of piling everything into one growing file. Add a new page by
 * creating a folder here and listing its rule below.
 */
export const rules: ResponsivePageRule[] = [...userPageRules];

type RouteTest = ResponsivePageRule['route'];

/**
 * Route test matching any page above that declared `widgetId` in its
 * `layout` list - so a shared widget (shared/header, shared/sidebar) can
 * scope itself to "wherever it's actually used" by reading that single
 * declaration, instead of a page list duplicated into the widget too.
 */
export const routesUsingLayout = (widgetId: LayoutWidgetId): RouteTest => {
  const patterns = rules
    .filter((rule) => rule.layout?.includes(widgetId))
    .map((rule) => rule.route)
    .filter((route): route is RegExp => route instanceof RegExp);

  if (patterns.length === 0) return false;
  return (_ctx, route) =>
    patterns.some((pattern) => pattern.test(route.pathname));
};
