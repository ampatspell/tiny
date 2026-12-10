// The app's dev dependencies tiny needs, in `package.json`: adapter-node and sass-embedded installed, and adapter-auto
// (`sv create`'s) uninstalled, with npm; and the install scripts of tiny's dependencies denied in `allowScripts`. Runs
// before the `vite` generator, which makes the config import adapter-node in place of adapter-auto.
import { log } from '@clack/prompts';
import { spawn } from 'node:child_process';
import { dependsOn, readPackage, writePackage } from '../../../files.js';
import { PACKAGE_FILE } from '../../../paths.js';
import type { Generator } from './generator.js';

/**
 * The packages installed as dev dependencies: adapter-node, as tiny runs on a Node server, keeping its database and
 * files on disk; sass-embedded, for the layout's `global.scss`.
 */
const PACKAGES = ['@sveltejs/adapter-node', 'sass-embedded'];
/** `sv create`'s adapter: replaced by adapter-node. */
const AUTO_ADAPTER_PACKAGE = '@sveltejs/adapter-auto';

/**
 * The packages under tiny whose install scripts npm asks the app to review: none is needed, as each ships its native
 * binary prebuilt (better-sqlite3 in its package, @parcel/watcher in a package per platform, fsevents in its package).
 * Denied in `allowScripts`, npm skips them without a warning.
 */
const DENIED_SCRIPTS = ['better-sqlite3', '@parcel/watcher', 'fsevents'];

/** Denies `DENIED_SCRIPTS` in the app's `allowScripts`, but for those it has an entry for (kept, the app's to edit). */
const denyScripts = (root: string) => {
  const pkg = readPackage(root);
  const allowScripts = (pkg.allowScripts ?? {}) as Record<string, boolean>;
  const covered = Object.keys(allowScripts).map((key) => {
    // `name` or `name@versions`, the name maybe scoped
    const at = key.indexOf('@', 1);
    return at === -1 ? key : key.slice(0, at);
  });
  const denied = DENIED_SCRIPTS.filter((name) => {
    return !covered.includes(name);
  });
  if (denied.length === 0) {
    log.step(`Kept allowScripts in ${PACKAGE_FILE}`);
    return;
  }
  pkg.allowScripts = { ...allowScripts, ...Object.fromEntries(denied.map((name) => [name, false])) };
  writePackage(root, pkg);
  log.step(`Denied the install scripts of ${denied.join(', ')} in ${PACKAGE_FILE}`);
};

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

/**
 * Denies the install scripts of tiny's dependencies, then installs those of `PACKAGES` the app doesn't depend on as dev
 * dependencies, and uninstalls adapter-auto if it does.
 */
export const dependencies: Generator = async (root) => {
  denyScripts(root);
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
