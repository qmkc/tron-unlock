/**
 * Thin wrapper over `chrome.i18n.getMessage` for the extension's own UI strings (buttons,
 * labels, placeholders, tooltips). Chrome picks the message set automatically from the
 * browser's language, falling back to `_locales/en` (this extension's `default_locale`) —
 * no in-app language switcher needed. See each locale's messages.json under
 * `public/_locales` for the catalog.
 *
 * Not used for errors returned by `core/page-scripts.ts` — those run inside the *inspected
 * page's* JS realm, where `chrome.i18n` doesn't exist, so they stay English for now.
 */
export function t(key: string, substitutions?: string | string[]): string {
  const message = chrome.i18n.getMessage(key, substitutions);
  // Falling back to the key itself (rather than '') makes a missing/typo'd key obvious in
  // the UI instead of silently rendering blank.
  return message || key;
}
