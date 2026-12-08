import { t } from '@/core/i18n';

chrome.devtools.panels.elements.createSidebarPane(
  t('sidebarTitle'),
  (sidebar) => {
    sidebar.setPage('src/sidebar/sidebar.html');
  },
);

chrome.devtools.panels.create(
  t('panelTitle'),
  'icons/icon16.png',
  'src/scope-panel/scope-panel.html',
);
