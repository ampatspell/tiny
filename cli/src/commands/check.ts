import { log, outro } from '@clack/prompts';
import { hasScript } from '../files.js';
import { FORMAT_SCRIPT } from '../format.js';
import { npm, npmQuiet } from '../npm.js';

/** A script of the app's that `tiny check` runs, and what it's for. */
type Step = {
  script: string;
  /** Run only to change files, so not where nobody would commit them. */
  isFix?: boolean;
  /** Whether what it says, which is long, is only shown if it fails. */
  isQuiet?: boolean;
};

/** The app's scripts, as `sv create` names them, in order. */
const STEPS: Step[] = [
  { script: FORMAT_SCRIPT, isFix: true, isQuiet: true },
  { script: 'check' },
  { script: 'lint' },
  { script: 'build', isQuiet: true },
];

/** Has `tiny()` of `@ampatspell/tiny/vite` fail the build if it warns of remote functions. */
const CHECK_ENV = { TINY_CHECK: 'true' };

/** Runs the script `step` of the app at `root`; whether it passed. */
const runStep = async (root: string, { script, isQuiet }: Step) => {
  log.step(`npm run ${script}`);
  const args = ['run', script];
  if (!isQuiet) {
    return (await npm(root, args, CHECK_ENV)) === 0;
  }
  const { code, output } = await npmQuiet(root, args, CHECK_ENV);
  if (code !== 0) {
    process.stdout.write(output);
  }
  return code === 0;
};

/**
 * Checks the app with its own scripts, those it has: formats it, unless in CI, then checks its types, lints it and
 * builds it. Runs them all, and throws if any failed.
 */
export const check = async () => {
  if (process.env.TINY_CHECK) {
    throw new Error(
      "`tiny check` runs the app's scripts, so none of them can run it: name the one that does otherwise",
    );
  }
  const root = process.cwd();
  const failed: string[] = [];
  for (const step of STEPS) {
    const { script } = step;
    if (step.isFix && process.env.CI) {
      continue;
    }
    if (!hasScript(root, script)) {
      log.warn(`Skipped ${script}: the app's package.json has no such script`);
      continue;
    }
    if (!(await runStep(root, step))) {
      failed.push(script);
    }
  }
  if (failed.length > 0) {
    throw new Error(`Failed: ${failed.join(', ')}, see above`);
  }
  outro('Checked');
};
