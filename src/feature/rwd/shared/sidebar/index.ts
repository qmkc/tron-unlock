import * as sidebarCssModule from './sidebar.scss?inline&hot';
import type { LayoutWidget } from '../../types';
import { createRwdDrawer } from '../components/menu-open';
import { LAYOUT_WIDGET } from '../widgets';

export const dashboardSidebarApply = () =>
  createRwdDrawer({ name: 'sidebar', breakpoint: 768 }).destroy;

export const dashboardSidebarWidget: LayoutWidget = {
  id: LAYOUT_WIDGET.dashboardSidebar,
  css: sidebarCssModule,
  apply: dashboardSidebarApply,
};
