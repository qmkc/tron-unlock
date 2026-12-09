import * as courseHeaderCssModule from './course-header.scss?inline&hot';
import type { LayoutWidget } from '../../../types';
import { LAYOUT_WIDGET } from '../ids';

export const courseHeaderWidget: LayoutWidget = {
  id: LAYOUT_WIDGET.courseHeader,
  css: courseHeaderCssModule,
  detect: (doc: Document) =>
    !!doc.querySelector('.course-header-container .course-header-content'),
};
