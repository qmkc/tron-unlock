import * as userIndexCssModule from './1-user-index.scss?inline&hot';
import * as userCoursesCssModule from './2-user-courses.scss?inline&hot';
import * as userResourcesFilesCssModule from './3-user-resources-files.scss?inline&hot';
import * as userSettingsCssModule from './4-user-settings.scss?inline&hot';
import * as userSitesMenuCssModule from './5-user-sites-menu.scss?inline&hot';
import * as userResourceGroupsCssModule from './6-user-resource-groups.scss?inline&hot';
import * as userResourcesVideoQuizzesCssModule from './7-user-resources-video-quizzes.scss?inline&hot';
import * as userResourcesSubjectLibsCssModule from './8-user-resources-subject-libs.scss?inline&hot';
import * as userResourcesSharedCssModule from './9-user-resources-shared.scss?inline&hot';
import * as userResourcesTrackUserCssModule from './10-user-resources-track-user.scss?inline&hot';
import * as userResourcesCollectionCssModule from './11-user-resources-collection.scss?inline&hot';
import { simpleRoute } from '../../engine';
import { LAYOUT_WIDGET } from '../../shared/widgets';
import type { ResponsivePageRule } from '../../types';

const LAYOUT = [LAYOUT_WIDGET.headerNav, LAYOUT_WIDGET.dashboardSidebar];

export const userPageRules: ResponsivePageRule[] = [
  simpleRoute(
    'user-index', // 1
    /^\/user\/index$/, // 首頁 [/user/index]
    { css: userIndexCssModule },
    LAYOUT,
  ),
  simpleRoute(
    'user-courses', // 2
    /^\/user\/courses$/, // 我的課程 [/user/courses]
    { css: userCoursesCssModule },
    LAYOUT,
  ),
  simpleRoute(
    'user-resources-files', // 3 檔案 [/user/resources/files]
    /^\/user\/resources\/files$/,
    { css: userResourcesFilesCssModule },
    [...LAYOUT, LAYOUT_WIDGET.popupArea],
  ),
  simpleRoute(
    'user-settings', // 4
    /^\/user\/settings$/, // TODO: 個人設定 [/user/settings]
    { css: userSettingsCssModule },
    LAYOUT,
  ),
  simpleRoute(
    'user-sites-menu', // 5
    /^\/user\/sites-menu$/, // TODO: 網站選單 [/user/sites-menu]
    { css: userSitesMenuCssModule },
    LAYOUT,
  ),
  simpleRoute(
    'user-resource-groups', // 6
    /^\/user\/resource-groups$/, // TODO: 我的小組 [/user/resource-groups]
    { css: userResourceGroupsCssModule },
    [...LAYOUT, LAYOUT_WIDGET.popupArea],
  ),
  simpleRoute(
    'user-resources-video-quizzes', // 8
    /^\/user\/resources\/video-quizzes$/, // TODO: 互動教材 [/user/resources/video-quizzes]
    { css: userResourcesVideoQuizzesCssModule },
    LAYOUT,
  ),
  simpleRoute(
    'user-resources-subject-libs', // 9
    /^\/user\/resources\/subject-libs$/, // TODO: 個人題庫 [/user/resources/subject-libs]
    { css: userResourcesSubjectLibsCssModule },
    [...LAYOUT, LAYOUT_WIDGET.popupArea],
  ),
  simpleRoute(
    'user-resources-shared', // 10
    /^\/user\/resources\/shared$/, // TODO: 我的分享 [/user/resources/shared]
    { css: userResourcesSharedCssModule },
    LAYOUT,
  ),
  simpleRoute(
    'user-resources-track-user', // 11
    /^\/user\/resources\/track-user$/, // TODO: 我的追蹤 [/user/resources/track-user]
    { css: userResourcesTrackUserCssModule },
    LAYOUT,
  ),
  simpleRoute(
    'user-resources-collection', // 12
    /^\/user\/resources\/collection$/, // TODO: 我的收藏 [/user/resources/collection]
    { css: userResourcesCollectionCssModule },
    LAYOUT,
  ),
];
