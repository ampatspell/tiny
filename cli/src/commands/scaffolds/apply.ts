// Applying a scaffold to the app: its files, migrations, registration and thumbnails.
import { confirm, log } from '@clack/prompts';
import fs from 'node:fs';
import path from 'node:path';
import { keptAppFile, hasAppFile, readAppFile, writeAppFile } from '../../files.js';
import { RESOURCES_FILE, THUMBNAILS_FILE } from '../../paths.js';
import { orExit } from '../../prompts.js';
import { loadFile } from './github.js';
import { addRegistration, createResources, extractRegistration, isRegistered } from './register.js';
import type { ResourceScaffold, Scaffold } from './schema.js';

/** `<timestamp>_<description>.ts`, as `tiny migration` names them. */
const MIGRATION = /^(\d{14})_(.+\.ts)$/;

/** Whether to overwrite the app's `file`: asked, or not without a terminal to ask in. */
const shouldOverwrite = async (file: string) => {
  if (!process.stdin.isTTY) {
    return false;
  }
  return orExit(await confirm({ message: `Overwrite ${file}?`, initialValue: false }));
};

/** Writes the playground's `file` into the app at `root`, asking before it overwrites one the app has. */
const copyFile = async (root: string, file: string) => {
  if (hasAppFile(root, file) && !(await shouldOverwrite(file))) {
    keptAppFile(file);
    return;
  }
  writeAppFile(root, file, await loadFile(file), { updated: 'Replaced' });
};

/** A migration timestamp, as `tiny migration`'s: `date` in UTC, to the second. */
const timestamp = (date: Date) => {
  return date.toISOString().replace(/\D/g, '').slice(0, 14);
};

/**
 * Writes the playground's migrations into the app, timestamped now (in order, a second apart) so they run after the
 * app's own. One the app already has (by description) is kept.
 */
const copyMigrations = async (root: string, files: string[]) => {
  const now = Date.now();
  for (const [index, file] of files.entries()) {
    const directory = path.dirname(file);
    const match = MIGRATION.exec(path.basename(file));
    if (!match) {
      throw new Error(`${file} isn't named as a migration: <timestamp>_<description>.ts`);
    }
    const [, , description] = match;
    const existing = fs.existsSync(path.join(root, directory))
      ? fs.readdirSync(path.join(root, directory)).find((each) => {
          return MIGRATION.exec(each)?.[2] === description;
        })
      : undefined;
    if (existing) {
      keptAppFile(path.join(directory, existing));
      continue;
    }
    const name = path.join(directory, `${timestamp(new Date(now + index * 1000))}_${description}`);
    writeAppFile(root, name, await loadFile(file));
  }
};

/** Registers the scaffold `name` in the app's `resources.ts`, as the playground's does; creates it if there is none. */
const register = async (root: string, name: string, scaffold: ResourceScaffold) => {
  const current = readAppFile(root, RESOURCES_FILE);
  if (current !== undefined && isRegistered(current, name)) {
    keptAppFile(RESOURCES_FILE, `: it registers ${name}`);
    return;
  }
  const registration = extractRegistration(await loadFile(RESOURCES_FILE), name, scaffold);
  const content = current === undefined ? createResources(registration) : addRegistration(current, registration);
  writeAppFile(root, RESOURCES_FILE, content, { note: `: registers ${name}` });
};

/** Warns of the thumbnails the scaffold uses that the app's `thumbnails.ts` doesn't seem to define. */
const checkThumbnails = (root: string, { thumbnails }: Scaffold) => {
  if (thumbnails.length === 0) {
    return;
  }
  const source = readAppFile(root, THUMBNAILS_FILE) ?? '';
  const missing = thumbnails.filter((name) => {
    return !new RegExp(`\\b${name}\\s*:`).test(source);
  });
  if (missing.length > 0) {
    log.warn(`Define the thumbnails it uses in ${THUMBNAILS_FILE}: ${missing.join(', ')}`);
  }
};

/** Adds the scaffold `name` to the app at `root`: its files, and for a resource its registration. */
export const applyScaffold = async (root: string, name: string, scaffold: Scaffold) => {
  const { migrations, resource, lib, routes } = scaffold.files;
  await copyMigrations(root, migrations);
  for (const file of [...resource, ...lib, ...routes]) {
    await copyFile(root, file);
  }
  if (scaffold.kind !== 'files') {
    await register(root, name, scaffold);
  }
  checkThumbnails(root, scaffold);
};
