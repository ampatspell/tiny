import { addVariables } from '../edits/env.js';
import { installPackages } from '../edits/package.js';
import { addSourceMaps } from '../edits/vite.js';
import type { Generator } from '../generator.js';
import { readTemplate } from '../templates.js';

/** The template `errors.ts` is copied from, and of the variable it reports with, public as the browser does too. */
const TEMPLATE = 'sentry';

/** The package `errors.ts` reports errors with, and the Vite config uploads source maps with. */
const PACKAGE = '@ampatspell/tiny-sentry';

/** `tiny generate sentry`: reports the app's errors to Sentry, and uploads its source maps. Safe to rerun. */
export const sentry: Generator = {
  hint: "reports the app's errors to Sentry, or a server like it, and uploads its source maps",
  description: [
    "Reports the app's errors, on the server and in the browser, to Sentry or a server that takes its events, such as",
    "rustrak. Adds what the app doesn't have yet, in order:",
    '',
    '  dependencies  @ampatspell/tiny-sentry, installed with npm',
    '  vite          sentrySourceMaps() in the Vite config: a production build uploads its source maps, if SENTRY_URL,',
    '                SENTRY_PROJECT and SENTRY_AUTH_TOKEN are set where it builds',
    '  env           SENTRY_DSN in src/env.ts: where errors are reported to; only logged without it',
    '  files         src/tiny/errors.ts, which reports them (asks before overwriting it)',
  ].join('\n'),
  overwrites: true,
  run: async ({ workspace }) => {
    await installPackages(workspace.root, [PACKAGE]);
    addSourceMaps(workspace);
    addVariables(workspace, readTemplate(TEMPLATE, 'env.ts'));
    await workspace.copy(TEMPLATE);
  },
};
