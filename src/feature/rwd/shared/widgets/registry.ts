import { courseHeaderWidget } from './course-header';
import { headerNavWidget } from './header';
import { popupAreaWidget } from './popup-area';
import { dashboardSidebarWidget } from './sidebar';
import { simpleRoute } from '../../engine';
import type { LayoutWidget, ResponsivePageRule } from '../../types';

/**
 * Registry of shared layout widgets - add a new widget folder (its own
 * css + apply, exporting a `LayoutWidget` descriptor) and list it here;
 * no per-widget rule-building boilerplate needed beyond this one line.
 */
const layoutWidgets: LayoutWidget[] = [
  headerNavWidget,
  popupAreaWidget,
  dashboardSidebarWidget,
  courseHeaderWidget,
];

/**
 * No route test - these widgets aren't tied to the handful of pages that
 * have their own CSS fixes under pages/, they run on every page of the
 * site and self-gate via `whenPresent` (does this page actually have the
 * anchor element?).
 */
export const createLayoutRules = (): ResponsivePageRule[] =>
  layoutWidgets.map(({ id, ...variant }) => simpleRoute(id, true, variant));
