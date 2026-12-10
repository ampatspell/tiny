// Reading and writing the app's files, by their path in the app, logging what was written.
import { log } from '@clack/prompts';
import fs from 'node:fs';
import path from 'node:path';
import { PACKAGE_FILE } from './paths.js';

/** Whether the app at `root` has `file`. */
export const hasAppFile = (root: string, file: string) => {
  return fs.existsSync(path.join(root, file));
};

/** The app's `file`, or `undefined` if it has none. */
export const readAppFile = (root: string, file: string) => {
  const target = path.join(root, file);
  return fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : undefined;
};

export interface WriteOptions {
  /** How an existing file's change is logged. @default 'Updated' */
  updated?: string;
  /** Said after the file's name in the log, e.g. `: registers galleries`. */
  note?: string;
  /** Log it. @default true */
  log?: boolean;
}

/** Writes the app's `file`, with its folders, and logs it as created or `updated`. */
export const writeAppFile = (
  root: string,
  file: string,
  content: string,
  { updated = 'Updated', note = '', log: logged = true }: WriteOptions = {},
) => {
  const target = path.join(root, file);
  const existed = fs.existsSync(target);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
  if (logged) {
    log.step(`${existed ? updated : 'Created'} ${file}${note}`);
  }
};

/** Logs that the app's `file` was kept as it is. */
export const keptAppFile = (file: string, note = '') => {
  log.step(`Kept ${file}${note}`);
};

/** What tiny reads of and adds to the app's `package.json`; the rest is kept. */
export interface PackageJson {
  imports?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  [key: string]: unknown;
}

/** The app's `package.json`. */
export const readPackage = (root: string) => {
  return JSON.parse(fs.readFileSync(path.join(root, PACKAGE_FILE), 'utf8')) as PackageJson;
};

/** Writes the app's `package.json`, as npm does: two spaces, a trailing newline. */
export const writePackage = (root: string, pkg: PackageJson) => {
  fs.writeFileSync(path.join(root, PACKAGE_FILE), `${JSON.stringify(pkg, null, 2)}\n`);
};

/** Whether `pkg` depends on `name`, in its dependencies or devDependencies. */
export const dependsOn = (pkg: PackageJson, name: string) => {
  return pkg.dependencies?.[name] !== undefined || pkg.devDependencies?.[name] !== undefined;
};
