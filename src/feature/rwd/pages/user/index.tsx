import { MK_HIDDEN_SCROLL_CLASS } from '@/constants';
import { skipHookFunc } from '@/hook';
import { body, doc, mount, win } from '@/utils/dom/element';

import userIndexCss from './user-index.scss?inline';
import { simpleRoute } from '../../engine';
import type { ResponsivePageRule } from '../../types';

export const userPageRules: ResponsivePageRule[] = [
  simpleRoute('user-index', /^\/user\/index$/, {
    css: userIndexCss,
    apply() {
      const BP = 768;

      const toggleSide = (open?: boolean) => {
        const htmlClassList = doc.documentElement.classList;

        htmlClassList.toggle(
          `${MK_HIDDEN_SCROLL_CLASS}-rwd-sidebar`,
          htmlClassList.toggle('mk-tc-rwd-sidebar-open', open),
        );
      };

      const close = () => toggleSide(false);

      const createSidebarToggleButton = () => {
        return (
          <>
            <button
              className="mk-tc-rwd-sidebar-toggle"
              aria-label="開啟選項"
              onClick={() => toggleSide()}
            >
              <span></span>
              <span></span>
              <span></span>
            </button>
            <div
              className="mk-tc-rwd-sidebar-backdrop"
              onClick={() => close()}
            ></div>
          </>
        );
      };

      mount(createSidebarToggleButton(), body);

      const keydownHandler = skipHookFunc((e: KeyboardEvent) => {
        if (e.key === 'Escape') close();
      });
      const handleResize = skipHookFunc(() => {
        if (innerWidth > BP) close();
      });

      doc.addEventListener('keydown', keydownHandler);
      win.addEventListener('resize', handleResize);

      return () => {
        doc.removeEventListener('keydown', keydownHandler);
        win.removeEventListener('resize', handleResize);
      };
    },
  }),
];
