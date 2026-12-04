import * as courseContentCssModule from './1-course-content.scss?inline&hot';
import { simpleRoute } from '../../engine';
import type { ResponsivePageRule } from '../../types';

export const coursePageRules: ResponsivePageRule[] = [
  simpleRoute(
    'course-content', // 1
    /^\/course\/[0-9]+\/content$/, // 課程內容 [/course/xxx/content]
    { css: courseContentCssModule },
  ),
];
