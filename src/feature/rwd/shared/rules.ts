import type { Feature } from '@/core';

import { headerNavWidget } from './header';
import { popupAreaWidget } from './popup-area';
import { dashboardSidebarWidget } from './sidebar';
import type { LayoutWidgetId } from './widgets';
import { simpleRoute } from '../engine';
import type { LayoutWidget, ResponsivePageRule } from '../types';

/**
 * Registry of shared layout widgets - add a new widget folder (its own
 * css + apply, exporting a `LayoutWidget` descriptor) and list it here;
 * no per-widget rule-building boilerplate needed beyond this one line.
 */
const layoutWidgets: LayoutWidget[] = [
  headerNavWidget,
  popupAreaWidget,
  dashboardSidebarWidget,
];

export const createLayoutRules = (
  routeFor: (widgetId: LayoutWidgetId) => Feature['test'],
): ResponsivePageRule[] =>
  layoutWidgets.map(({ id, ...variant }) =>
    simpleRoute(id, routeFor(id), variant),
  );
