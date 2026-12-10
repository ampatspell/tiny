// The app's adapter in `package.json`: adapter-node installed, and adapter-auto (`sv create`'s) uninstalled, with npm.
// Runs before the `vite` generator, which makes the config import adapter-node in place of adapter-auto.
import { log } from '@clack/prompts';
import { spawn } from 'node:child_process';
import { dependsOn, readPackage } from '../../../files.js';
import { PACKAGE_FILE } from '../../../paths.js';
import type { Generator } from './generator.js';

/** The adapter tiny runs on: a Node server, as it keeps its database and files on disk. */
const ADAPTER_PACKAGE = '@sveltejs/adapter-node';
/** `sv create`'s adapter: replaced by adapter-node. */
const AUTO_ADAPTER_PACKAGE = '@sveltejs/adapter-auto';

/** Runs `npm …args` in `root`, its output in the terminal. Throws if it fails. */
const npm = async (root: string, args: string[]) => {
  const command = `npm ${args.join(' ')}`;
  const code = await new Promise<number | null>((resolve, reject) => {
    // npm is `npm.cmd` on Windows, run through the shell
    spawn('npm', args, { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' })
      .on('error', reject)
      .on('exit', resolve);
  });
  if (code !== 0) {
    throw new Error(`\`${command}\` exited with ${code}`);
  }
};

/** Installs adapter-node as a dev dependency if the app doesn't depend on it, and uninstalls adapter-auto if it does. */
export const adapter: Generator = async (root) => {
  if (dependsOn(readPackage(root), ADAPTER_PACKAGE)) {
    log.step(`Kept ${ADAPTER_PACKAGE} in ${PACKAGE_FILE}`);
  } else {
    log.step(`Installing ${ADAPTER_PACKAGE}`);
    await npm(root, ['install', '--save-dev', ADAPTER_PACKAGE]);
  }
  if (dependsOn(readPackage(root), AUTO_ADAPTER_PACKAGE)) {
    log.step(`Uninstalling ${AUTO_ADAPTER_PACKAGE}`);
    await npm(root, ['uninstall', AUTO_ADAPTER_PACKAGE]);
  }
};
