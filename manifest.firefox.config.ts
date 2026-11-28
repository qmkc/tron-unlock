import { LEARNING_PLATFORM_DOMAINS } from './const.ts';
import pkg from './package.json' with { type: 'json' };

import { defineManifest } from '@crxjs/vite-plugin';

const matches = LEARNING_PLATFORM_DOMAINS.map(
  (domain) => `https://${domain}/*`,
);

// Mirrors manifest.config.ts's version-string handling - see the comment
// there for why Chrome's numeric-only `version` needs a fallback.
const numericVersion = pkg.version.match(/^\d+\.\d+\.\d+/)?.[0];
const manifestVersion = numericVersion
  ? numericVersion === pkg.version
    ? pkg.version
    : `${numericVersion}.${process.env.GITHUB_RUN_NUMBER ?? 0}`
  : '0.0.0';

export default defineManifest({
  manifest_version: 3,
  name: pkg.name,
  version: manifestVersion,
  version_name: pkg.version,
  icons: {
    48: 'public/logo.png',
  },
  action: {
    // no default_popup: keep chrome.action.onClicked usable for placement routing
  },
  content_scripts: [
    {
      js: ['src/main.ts'],
      matches,
      world: 'MAIN',
      run_at: 'document_start',
    },
    {
      js: ['extension/relay.ts'],
      matches,
      run_at: 'document_start',
    },
  ],
  permissions: [
    'contentSettings', // for video mute
    'storage', // for panel config persistence
    'tabs', // for video mute
  ],
  background: {
    scripts: ['extension/background.ts'],
  },
  browser_specific_settings: {
    gecko: {
      id: `${pkg.name}@qmkc.github.io`,
    },
  },
});
