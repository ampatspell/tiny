// The CLI the app in the working directory installs, which a `tiny` installed elsewhere (globally) hands over to.
import { realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PACKAGE_FILE } from './paths.js';

/**
 * The entry (`dist/index.js`) of the `@ampatspell/tiny-cli` that the app at `root` gets with its `@ampatspell/tiny`,
 * if it isn't this one: so that the app runs the CLI of the tiny it depends on, not a global one's. Undefined if
 * `root` has none installed, as outside an app.
 */
export const localEntry = (root: string) => {
  try {
    const tiny = createRequire(path.join(root, PACKAGE_FILE)).resolve('@ampatspell/tiny/package.json');
    const entry = realpathSync(createRequire(tiny).resolve('@ampatspell/tiny-cli/dist/index.js'));
    const self = realpathSync(fileURLToPath(import.meta.resolve('./index.js')));
    if (entry !== self) {
      return entry;
    }
  } catch {
    // Not installed: this one runs, and says if `root` isn't an app
  }
};
