// The app's dev dependencies tiny needs, in `package.json`: adapter-node and sass-embedded installed, and adapter-auto
// (`sv create`'s) uninstalled, with npm. Runs before the `vite` generator, which makes the config import adapter-node in
// place of adapter-auto.
import { log } from '@clack/prompts';
import { spawn } from 'node:child_process';
import { dependsOn, readPackage } from '../../../files.js';
import { PACKAGE_FILE } from '../../../paths.js';
import type { Generator } from './generator.js';

/**
 * The packages installed as dev dependencies: adapter-node, as tiny runs on a Node server, keeping its database and
 * files on disk; sass-embedded, for the layout's `global.scss`.
 */
const PACKAGES = ['@sveltejs/adapter-node', 'sass-embedded'];
/** `sv create`'s adapter: replaced by adapter-node. */
const AUTO_ADAPTER_PACKAGE = '@sveltejs/adapter-auto';

/** Runs `npm …args` in `root`, its output in the terminal. Throws if it fails. */
const npm = async (root: string, args: string[]) => {
  const code = await new Promise<number | null>((resolve, reject) => {
    // npm is `npm.cmd` on Windows, run through the shell
    spawn('npm', args, { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' })
      .on('error', reject)
      .on('exit', resolve);
  });
  if (code !== 0) {
    throw new Error(`\`npm ${args.join(' ')}\` exited with ${code}`);
  }
};

/** Installs those of `PACKAGES` the app doesn't depend on as dev dependencies, and uninstalls adapter-auto if it does. */
export const dependencies: Generator = async (root) => {
  const pkg = readPackage(root);
  const missing = PACKAGES.filter((name) => {
    return !dependsOn(pkg, name);
  });
  for (const name of PACKAGES) {
    if (!missing.includes(name)) {
      log.step(`Kept ${name} in ${PACKAGE_FILE}`);
    }
  }
  if (missing.length > 0) {
    log.step(`Installing ${missing.join(', ')}`);
    await npm(root, ['install', '--save-dev', ...missing]);
  }
  if (dependsOn(readPackage(root), AUTO_ADAPTER_PACKAGE)) {
    log.step(`Uninstalling ${AUTO_ADAPTER_PACKAGE}`);
    await npm(root, ['uninstall', AUTO_ADAPTER_PACKAGE]);
  }
};
