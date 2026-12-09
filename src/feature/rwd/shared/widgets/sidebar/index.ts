import * as sidebarCssModule from './sidebar.scss?inline&hot';
import type { LayoutWidget } from '../../../types';
import { createRwdDrawer } from '../../components/menu-open';
import { whenPresent } from '../../detect';
import { LAYOUT_WIDGET } from '../ids';

export const dashboardSidebarWidget: LayoutWidget = {
  id: LAYOUT_WIDGET.dashboardSidebar,
  apply: whenPresent(
    '.user-index.row > .menu-side',
    sidebarCssModule,
    () => createRwdDrawer({ name: 'sidebar', breakpoint: 768 }).destroy,
  ),
};
