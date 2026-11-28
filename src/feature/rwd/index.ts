import type {
  CategoryTranslationRegistry,
  FeatureGroupTranslation,
  GroupBuilder,
  TabBuilder,
} from '@/core';

import rwdI18n from './_i18n.json';
import { createResponsiveFeature } from './engine';
import { rules } from './pages';

export type RwdI18nType = typeof rwdI18n;
export type RwdGroupI18nType = RwdI18nType['zh_TW']['groups'];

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
  tab.withI18n(rwdI18n).group('pages', createRwdPagesPlugins);
};
