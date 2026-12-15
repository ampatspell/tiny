// The app's `package.json`: the `#tiny/*` import, the install scripts tiny's dependencies don't need denied, its
// dependencies (tiny-resend) and dev dependencies (adapter-node and sass-embedded, adapter-node in place of
// adapter-auto), installed with npm.
import { log } from '@clack/prompts';
import { transforms } from '@sveltejs/sv-utils';
import { spawn } from 'node:child_process';
import { dependsOn, readPackage } from '../../../files.js';
import { PACKAGE_FILE, TINY_DIR } from '../../../paths.js';
import type { Workspace } from '../workspace.js';

/** The subpath import added to the app's `package.json`, for what it defines in `src/tiny`. */
const IMPORT = { key: '#tiny/*', value: `./${TINY_DIR}/*` };

/** The packages installed as dependencies: tiny-resend, which bootstrap's `server.ts` sends emails with. */
const PACKAGES = ['@ampatspell/tiny-resend'];
/**
 * The packages installed as dev dependencies: adapter-node, as tiny runs on a Node server, keeping its database and
 * files on disk; sass-embedded, for the layout's `global.scss`.
 */
const DEV_PACKAGES = ['@sveltejs/adapter-node', 'sass-embedded'];
/** `sv create`'s adapter: replaced by adapter-node. */
const AUTO_ADAPTER_PACKAGE = '@sveltejs/adapter-auto';

/**
 * The packages under tiny whose install scripts npm asks the app to review: none is needed, as each ships its native
 * binary prebuilt (better-sqlite3 in its package, @parcel/watcher in a package per platform, fsevents in its package).
 * Denied in `allowScripts`, npm skips them without a warning.
 */
const DENIED_SCRIPTS = ['better-sqlite3', '@parcel/watcher', 'fsevents'];

/** Adds `#tiny/*` to the app's `package.json` `imports`, unless it has one (kept, the app's to edit). */
export const addTinyImport = (workspace: Workspace) => {
  workspace.file(
    PACKAGE_FILE,
    transforms.json(({ data }) => {
      const imports = (data.imports ?? {}) as Record<string, string>;
      if (imports[IMPORT.key] !== undefined) {
        return false;
      }
      data.imports = { ...imports, [IMPORT.key]: IMPORT.value };
    }),
    { note: `: imports ${IMPORT.key}`, kept: `: imports ${IMPORT.key}` },
  );
};

/** The package a key of `allowScripts` is for: `name` or `name@versions`, the name maybe scoped. */
const packageOf = (key: string) => {
  const at = key.indexOf('@', 1);
  return at === -1 ? key : key.slice(0, at);
};

/** Denies `DENIED_SCRIPTS` in the app's `allowScripts`, but for those it has an entry for (kept, the app's to edit). */
const denyScripts = (workspace: Workspace) => {
  workspace.file(
    PACKAGE_FILE,
    transforms.json(({ data }) => {
      const allowScripts = (data.allowScripts ?? {}) as Record<string, boolean>;
      const covered = Object.keys(allowScripts).map(packageOf);
      const denied = DENIED_SCRIPTS.filter((name) => {
        return !covered.includes(name);
      });
      if (denied.length === 0) {
        return false;
      }
      data.allowScripts = { ...allowScripts, ...Object.fromEntries(denied.map((name) => [name, false])) };
    }),
    { note: `: denies the install scripts of ${DENIED_SCRIPTS.join(', ')}`, kept: ': its allowScripts' },
  );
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

/** Installs those of `packages` the app doesn't depend on, with `npm install` and `flags`. */
const install = async (root: string, packages: string[], flags: string[]) => {
  const pkg = readPackage(root);
  const missing = packages.filter((name) => {
    return !dependsOn(pkg, name);
  });
  for (const name of packages) {
    if (!missing.includes(name)) {
      log.step(`Kept ${name} in ${PACKAGE_FILE}`);
    }
  }
  if (missing.length > 0) {
    log.step(`Installing ${missing.join(', ')}`);
    await npm(root, ['install', ...flags, ...missing]);
  }
};

/**
 * Denies the install scripts of tiny's dependencies, then installs those of `PACKAGES` the app doesn't depend on as
 * dependencies and those of `DEV_PACKAGES` as dev dependencies, and uninstalls adapter-auto if it does. Runs before
 * `configureVite`, which makes the config import adapter-node in place of adapter-auto.
 */
export const installDependencies = async (workspace: Workspace) => {
  const { root } = workspace;
  denyScripts(workspace);
  await install(root, PACKAGES, []);
  await install(root, DEV_PACKAGES, ['--save-dev']);
  if (dependsOn(readPackage(root), AUTO_ADAPTER_PACKAGE)) {
    log.step(`Uninstalling ${AUTO_ADAPTER_PACKAGE}`);
    await npm(root, ['uninstall', AUTO_ADAPTER_PACKAGE]);
  }
};
