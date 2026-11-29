import userIndexCss from './1-user-index.scss?inline';
import userCoursesCss from './2-user-courses.scss?inline';
import userResourcesFilesCss from './3-user-resources-files.scss?inline';
import userSettingsCss from './4-user-settings.scss?inline';
import userSitesMenuCss from './5-user-sites-menu.scss?inline';
import userResourceGroupsCss from './6-user-resource-groups.scss?inline';
import userResourcesVideoQuizzesCss from './7-user-resources-video-quizzes.scss?inline';
import userResourcesSubjectLibsCss from './8-user-resources-subject-libs.scss?inline';
import userResourcesSharedCss from './9-user-resources-shared.scss?inline';
import userResourcesTrackUserCss from './10-user-resources-track-user.scss?inline';
import userResourcesCollectionCss from './11-user-resources-collection.scss?inline';
import { simpleRoute } from '../../engine';
import { LAYOUT_WIDGET } from '../../shared/widgets';
import type { ResponsivePageRule } from '../../types';

const LAYOUT = [LAYOUT_WIDGET.headerNav, LAYOUT_WIDGET.dashboardSidebar];

export const userPageRules: ResponsivePageRule[] = [
  simpleRoute(
    'user-index', // 1
    /^\/user\/index$/, // 首頁 [/user/index]
    { css: userIndexCss },
    LAYOUT,
  ),
  simpleRoute(
    'user-courses', // 2
    /^\/user\/courses$/, // 我的課程 [/user/courses]
    { css: userCoursesCss },
    LAYOUT,
  ),
  simpleRoute(
    'user-resources-files', // 3
    /^\/user\/resources\/files$/, // TODO: 我的資源 [/user/resources/files]
    { css: userResourcesFilesCss },
    LAYOUT,
  ),
  simpleRoute(
    'user-settings', // 4
    /^\/user\/settings$/, // TODO: 個人設定 [/user/settings]
    { css: userSettingsCss },
    LAYOUT,
  ),
  simpleRoute(
    'user-sites-menu', // 5
    /^\/user\/sites-menu$/, // TODO: 網站選單 [/user/sites-menu]
    { css: userSitesMenuCss },
    LAYOUT,
  ),
  simpleRoute(
    'user-resource-groups', // 6
    /^\/user\/resource-groups$/, // TODO: 我的小組 [/user/resource-groups]
    { css: userResourceGroupsCss },
    LAYOUT,
  ),
  simpleRoute(
    'user-resources-video-quizzes', // 8
    /^\/user\/resources\/video-quizzes$/, // TODO: 互動教材 [/user/resources/video-quizzes]
    { css: userResourcesVideoQuizzesCss },
    LAYOUT,
  ),
  simpleRoute(
    'user-resources-subject-libs', // 9
    /^\/user\/resources\/subject-libs$/, // TODO: 個人題庫 [/user/resources/subject-libs]
    { css: userResourcesSubjectLibsCss },
    LAYOUT,
  ),
  simpleRoute(
    'user-resources-shared', // 10
    /^\/user\/resources\/shared$/, // TODO: 我的分享 [/user/resources/shared]
    { css: userResourcesSharedCss },
    LAYOUT,
  ),
  simpleRoute(
    'user-resources-track-user', // 11
    /^\/user\/resources\/track-user$/, // TODO: 我的追蹤 [/user/resources/track-user]
    { css: userResourcesTrackUserCss },
    LAYOUT,
  ),
  simpleRoute(
    'user-resources-collection', // 12
    /^\/user\/resources\/collection$/, // TODO: 我的收藏 [/user/resources/collection]
    { css: userResourcesCollectionCss },
    LAYOUT,
  ),
];
