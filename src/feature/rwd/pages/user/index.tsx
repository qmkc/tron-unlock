import { waitElement } from '@/utils';

import userCoursesCss from './user-courses.scss?inline';
import userIndexCss from './user-index.scss?inline';
import { simpleRoute } from '../../engine';
import type { ResponsivePageRule } from '../../types';
import headerCss from '../_shared/base-home/header.scss?inline';
import sidebarToggleCss from '../_shared/base-home/sidebar.scss?inline';
import { createRwdDrawer } from '../_shared/components/menu-open';

export const dashboardSidebarApply = () =>
  createRwdDrawer({ name: 'sidebar', breakpoint: 768 }).destroy;

export const headerNavApply = () => {
  let destroyDrawer: (() => void) | undefined;

  console.log('headerNavApply');
  const signal = new AbortController();
  waitElement<HTMLElement>('.header > .layout-row', {
    signal: signal.signal,
  }).then((headerRow) => {
    console.log('headerNavApply: headerRow found', headerRow);

    destroyDrawer = createRwdDrawer({
      name: 'nav',
      breakpoint: 900,
      mountTo: headerRow,
      ariaLabel: '開啟選單',
      scrollLock: false,
      // backdrop: false,
      panel: headerRow.parentElement!,
      closeOnLinkSelector: 'a:not(.entry)',
    }).destroy;
  });

  return () => {
    signal.abort();
    destroyDrawer?.();
  };
};

export const userPageRules: ResponsivePageRule[] = [
  simpleRoute('user-index', /^\/user\/index$/, {
    css: [userIndexCss, sidebarToggleCss, headerCss],
    apply: [dashboardSidebarApply, headerNavApply],
  }),
  simpleRoute('user-courses', /^\/user\/courses$/, {
    css: [userCoursesCss, sidebarToggleCss, headerCss],
    apply: [dashboardSidebarApply, headerNavApply],
  }),
];
