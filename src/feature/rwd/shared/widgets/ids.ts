/**
 * Catalog of shared layout widget ids - the single place listing what's
 * available, so a page rule under pages/ can import this one dict instead
 * of reaching into each widget's own module just for its id.
 */
export const LAYOUT_WIDGET = {
  headerNav: 'header-nav',
  dashboardSidebar: 'dashboard-sidebar',
  popupArea: 'popup-area',
  courseHeader: 'course-header',
} as const;

export type LayoutWidgetId = (typeof LAYOUT_WIDGET)[keyof typeof LAYOUT_WIDGET];
