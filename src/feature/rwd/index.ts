import type {
  CategoryTranslationRegistry,
  FeatureGroupTranslation,
  GroupBuilder,
  TabBuilder,
} from '@/core';

import rwdI18n from './_i18n.json';
import { createResponsiveFeature } from './engine';
import { routesUsingLayout, rules } from './pages';
import { createLayoutRules } from './shared/rules';

export type RwdI18nType = typeof rwdI18n;
export type RwdGroupI18nType = RwdI18nType['zh_TW']['groups'];

const layoutRules = createLayoutRules(routesUsingLayout);

const createRwdLayoutPlugins = <
  TI18n extends CategoryTranslationRegistry = CategoryTranslationRegistry,
>(
  group: GroupBuilder<
    FeatureGroupTranslation<RwdGroupI18nType['layout']>,
    TI18n
  >,
) => {
  layoutRules.forEach((rule) => group.append(createResponsiveFeature(rule)));
};

const createRwdPagesPlugins = <
  TI18n extends CategoryTranslationRegistry = CategoryTranslationRegistry,
>(
  group: GroupBuilder<
    FeatureGroupTranslation<RwdGroupI18nType['pages']>,
    TI18n
  >,
) => {
  rules.forEach((rule) => group.append(createResponsiveFeature(rule)));
};

export const createRwdFeatureModule = (tab: TabBuilder) => {
  tab
    .withI18n(rwdI18n)
    .group('layout', createRwdLayoutPlugins)
    .group('pages', createRwdPagesPlugins);
};
