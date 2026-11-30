import { waitElement } from '@/utils';

import * as headerCssModule from './header.scss?inline&hot';
import type { LayoutWidget } from '../../types';
import { createRwdDrawer } from '../components/menu-open';
import { LAYOUT_WIDGET } from '../widgets';

export const headerNavApply = () => {
  let destroyDrawer: (() => void) | undefined;

  const signal = new AbortController();
  waitElement<HTMLElement>('.header > .layout-row', {
    signal: signal.signal,
  }).then((headerRow) => {
    destroyDrawer = createRwdDrawer({
      name: 'nav',
      breakpoint: 900,
      mountTo: headerRow,
      ariaLabel: '開啟選單',
      scrollLock: false,
      backdrop: false,
      panel: headerRow.parentElement!,
      closeOnLinkSelector: 'a:not(.entry)',
    }).destroy;
  });

  return () => {
    signal.abort();
    destroyDrawer?.();
  };
};

export const headerNavWidget: LayoutWidget = {
  id: LAYOUT_WIDGET.headerNav,
  css: headerCssModule,
  apply: headerNavApply,
};
