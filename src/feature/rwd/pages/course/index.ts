import * as courseContentCssModule from './1-course-content.scss?inline&hot';
import { simpleRoute } from '../../engine';
import type { ResponsivePageRule } from '../../types';

export const coursePageRules: ResponsivePageRule[] = [
  simpleRoute(
    'course-content', // 1
    /^\/course\/[0-9]+\/content$/, // 課程內容 [/course/xxx/content]
    { css: courseContentCssModule },
  ),
  simpleRoute(
    'course-bulletin', // 2
    /^\/course\/[0-9]+$/, // TODO 課程公告 [/course/xxx/bulletin]
    { css: courseContentCssModule },
  ),
  simpleRoute(
    'course-courseware', // 3
    /^\/course\/[0-9]+\/courseware$/, // TODO 課程教材 [/course/xxx/courseware]
    { css: courseContentCssModule },
  ),
  simpleRoute(
    'course-homework', // 4
    /^\/course\/[0-9]+\/homework$/, // TODO 課程作業 [/course/xxx/homework]
    { css: courseContentCssModule },
  ),
  simpleRoute(
    'course-exam', // 5
    /^\/course\/[0-9]+\/exam$/, // TODO 課程考試 [/course/xxx/exam]
    { css: courseContentCssModule },
  ),
  simpleRoute(
    'course-forum', // 6
    /^\/course\/[0-9]+\/forum$/, // TODO 課程討論 [/course/xxx/forum]
    { css: courseContentCssModule },
  ),
  simpleRoute(
    'course-questionnaire', // 7
    /^\/course\/[0-9]+\/questionnaire$/, // TODO 課程問答 [/course/xxx/questionnaire]
    { css: courseContentCssModule },
  ),
  simpleRoute(
    'course-classroom', // 8
    /^\/course\/[0-9]+\/classroom$/, // TODO 課程互動 [/course/xxx/classroom]
    { css: courseContentCssModule },
  ),
  simpleRoute(
    'course-group-set', // 9
    /^\/course\/[0-9]+\/group-set$/, // TODO 課程分組學習 [/course/xxx/group-set]
    { css: courseContentCssModule },
  ),
  simpleRoute(
    'course-note', // 10
    /^\/course\/[0-9]+\/note$/, // TODO 課程筆記 [/course/xxx/note]
    { css: courseContentCssModule },
  ),
  simpleRoute(
    'course-live-activities', // 11
    /^\/course\/[0-9]+\/live-activities$/, // TODO 課程直播 [/course/xxx/live-activities]
    { css: courseContentCssModule },
  ),
  simpleRoute(
    'course-enrollments', // 12
    /^\/course\/[0-9]+\/enrollments$/, // TODO 課程班級成員 [/course/xxx/enrollments]
    { css: courseContentCssModule },
  ),
  simpleRoute(
    'course-rollcall', // 13
    /^\/course\/[0-9]+\/rollcall$/, // TODO 課程點名紀錄 [/course/xxx/rollcall]
    { css: courseContentCssModule },
  ),
  simpleRoute(
    'course-inclass-report', // 14
    /^\/course\/[0-9]+\/inclass-report#\//, // TODO 課程課堂報告 [/course/xxx/inclass-report#/]
    { css: courseContentCssModule },
  ),
  simpleRoute(
    'course-score', // 15
    /^\/course\/[0-9]+\/score$/, // TODO 課程成績 [/course/xxx/score]
    { css: courseContentCssModule },
  ),
  simpleRoute(
    'course-my-stat', // 16
    /^\/course\/[0-9]+\/my-stat$/, // TODO 課程學習分析 [/course/xxx/my-stat]
    { css: courseContentCssModule },
  ),
  simpleRoute(
    'course-outline', // 17
    /^\/course\/[0-9]+\/outline$/, // TODO 課程大綱 [/course/xxx/outline]
    { css: courseContentCssModule },
  ),
  simpleRoute(
    'course-evaluation', // 18
    /^\/course\/[0-9]+\/evaluation$/, // TODO 課程考核評價 [/course/xxx/evaluation]
    { css: courseContentCssModule },
  ),
];
