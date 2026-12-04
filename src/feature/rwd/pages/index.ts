import { coursePageRules } from './course';
import { userPageRules } from './user';
import type { ResponsivePageRule } from '../types';

/**
 * One entry per page folder under pages/ - there are a lot of pages to
 * cover, so each gets its own folder (rule + any .scss variant files)
 * instead of piling everything into one growing file. Add a new page by
 * creating a folder here and listing its rule below.
 */
export const rules: ResponsivePageRule[] = [
  ...coursePageRules,
  ...userPageRules,
];
