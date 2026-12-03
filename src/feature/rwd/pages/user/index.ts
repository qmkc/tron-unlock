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
import type { ResponsivePageRule } from '../../types';

export const userPageRules: ResponsivePageRule[] = [
  simpleRoute(
    'user-index', // 1
    /^\/user\/index$/, // 首頁 [/user/index]
    { css: userIndexCssModule },
  ),
  simpleRoute(
    'user-courses', // 2
    /^\/user\/courses$/, // 我的課程 [/user/courses]
    { css: userCoursesCssModule },
  ),
  simpleRoute(
    'user-resources-files', // 3
    /^\/user\/resources\/files$/, // 檔案 [/user/resources/files]
    { css: userResourcesFilesCssModule },
  ),
  simpleRoute(
    'user-settings', // 4
    /^\/user\/settings$/, // TODO: 個人設定 [/user/settings]
    {
      css: userSettingsCssModule,
      apply() {
        // TODO check change-name RWD (wait dev hook api or force edit angular scope)

        const observers: ResizeObserver[] = [];
        const bound = new WeakSet<Element>();

        const fixCropper = (area: Element) => {
          const img = area.querySelector('img.original-avatar');
          const cropper = img && (window as any).jQuery?.(img).data('cropper');
          if (!cropper) return;

          // 預設 200 會導致容器 <= 200 時 resize() 永遠 early return
          cropper.options.minContainerWidth = 50;
          cropper.options.minContainerHeight = 50;
          cropper.resize();
        };

        const mo = new MutationObserver(() => {
          const area = document.querySelector(
            '#change-avatar-popup .upload-area',
          );
          if (!area?.querySelector('.cropper-container') || bound.has(area)) {
            return;
          }

          bound.add(area);

          const ro = new ResizeObserver(() => fixCropper(area));
          ro.observe(area);
          observers.push(ro);
        });
        mo.observe(document.body, { childList: true, subtree: true });

        return () => {
          mo.disconnect();
          observers.forEach((ro) => ro.disconnect());
        };
      },
    },
  ),
  simpleRoute(
    'user-sites-menu', // 5
    /^\/user\/sites-menu$/, // TODO: 網站選單 [/user/sites-menu]
    { css: userSitesMenuCssModule },
  ),
  simpleRoute(
    'user-resource-groups', // 6
    /^\/user\/resource-groups$/, // TODO: 我的小組 [/user/resource-groups]
    { css: userResourceGroupsCssModule },
  ),
  simpleRoute(
    'user-resources-video-quizzes', // 8
    /^\/user\/resources\/video-quizzes$/, // TODO: 互動教材 [/user/resources/video-quizzes]
    { css: userResourcesVideoQuizzesCssModule },
  ),
  simpleRoute(
    'user-resources-subject-libs', // 9
    /^\/user\/resources\/subject-libs$/, // TODO: 個人題庫 [/user/resources/subject-libs]
    { css: userResourcesSubjectLibsCssModule },
  ),
  simpleRoute(
    'user-resources-shared', // 10
    /^\/user\/resources\/shared$/, // TODO: 我的分享 [/user/resources/shared]
    { css: userResourcesSharedCssModule },
  ),
  simpleRoute(
    'user-resources-track-user', // 11
    /^\/user\/resources\/track-user$/, // TODO: 我的追蹤 [/user/resources/track-user]
    { css: userResourcesTrackUserCssModule },
  ),
  simpleRoute(
    'user-resources-collection', // 12
    /^\/user\/resources\/collection$/, // TODO: 我的收藏 [/user/resources/collection]
    { css: userResourcesCollectionCssModule },
  ),
];
