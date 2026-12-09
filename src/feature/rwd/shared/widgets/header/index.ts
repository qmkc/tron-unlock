import * as headerCssModule from './header.scss?inline&hot';
import type { LayoutWidget } from '../../../types';
import { createRwdDrawer } from '../../components/menu-open';
import { whenPresent } from '../../detect';
import { LAYOUT_WIDGET } from '../ids';

export const headerNavWidget: LayoutWidget = {
  id: LAYOUT_WIDGET.headerNav,
  apply: whenPresent<HTMLElement>(
    '.header > .layout-row',
    headerCssModule,
    (headerRow) =>
      createRwdDrawer({
        name: 'nav',
        breakpoint: 900,
        mountTo: headerRow,
        ariaLabel: '開啟選單',
        scrollLock: false,
        backdrop: false,
        panel: headerRow.parentElement!,
        closeOnLinkSelector: 'a:not(.entry)',
      }).destroy,
  ),
};
