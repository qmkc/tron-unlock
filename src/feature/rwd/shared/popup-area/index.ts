import * as popupAreaCssModule from './popup-area.scss?inline&hot';
import type { LayoutWidget } from '../../types';
import { LAYOUT_WIDGET } from '../widgets';

// popup-area
export const popupAreaWidget: LayoutWidget = {
  id: LAYOUT_WIDGET.popupArea,
  css: popupAreaCssModule,
};
