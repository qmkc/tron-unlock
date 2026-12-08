import packageJson from './package.json' with { type: 'json' };

import { defineManifest } from '@crxjs/vite-plugin';

export default defineManifest({
  manifest_version: 3,
  default_locale: 'en',
  name: '__MSG_appName__',
  version: packageJson.version,
  description: '__MSG_appDescription__',
  devtools_page: 'src/devtools/devtools.html',
  icons: {
    16: 'icons/icon16.png',
    32: 'icons/icon32.png',
    48: 'icons/icon48.png',
    128: 'icons/icon128.png',
  },
});
