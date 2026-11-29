import userCoursesCss from './user-courses.scss?inline';
import userIndexCss from './user-index.scss?inline';
import { simpleRoute } from '../../engine';
import { LAYOUT_WIDGET } from '../../shared/widgets';
import type { ResponsivePageRule } from '../../types';

const LAYOUT = [LAYOUT_WIDGET.headerNav, LAYOUT_WIDGET.dashboardSidebar];

export const userPageRules: ResponsivePageRule[] = [
  simpleRoute('user-index', /^\/user\/index$/, { css: userIndexCss }, LAYOUT),
  simpleRoute(
    'user-courses',
    /^\/user\/courses$/,
    { css: userCoursesCss },
    LAYOUT,
  ),
];
