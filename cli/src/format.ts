// The app's own formatter, run after tiny writes into the app, so that nobody has to.
import { log } from '@clack/prompts';
import { hasScript } from './files.js';
import { npmQuiet } from './npm.js';

/** The app's script that formats it, as `sv create` names it. */
export const FORMAT_SCRIPT = 'format';

/**
 * Formats the app at `root` with its `format` script, if its `package.json` has one: all of it, as the script does.
 * Warns if that fails, as what was written is there all the same.
 */
export const formatApp = async (root: string) => {
  if (!hasScript(root, FORMAT_SCRIPT)) {
    return;
  }
  const { code, output } = await npmQuiet(root, ['run', FORMAT_SCRIPT]);
  if (code === 0) {
    log.step(`Formatted the app: npm run ${FORMAT_SCRIPT}`);
  } else {
    log.warn(`Couldn't format the app: \`npm run ${FORMAT_SCRIPT}\` exited with ${code}\n${output.trim()}`);
  }
};
