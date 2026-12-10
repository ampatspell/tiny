// Applying a scaffold to the app: its files, migrations, registration and thumbnails.
import { cancel, confirm, isCancel, log } from '@clack/prompts';
import fs from 'node:fs';
import path from 'node:path';
import { loadFile } from './github.js';
import { addRegistration, createResources, extractRegistration, isRegistered, RESOURCES_FILE } from './register.js';
import type { Scaffold } from './schema.js';

/** Where the app's thumbnails are defined. */
const THUMBNAILS_FILE = 'src/tiny/thumbnails.ts';

/** `<timestamp>_<description>.ts`, as `tiny migration` names them. */
const MIGRATION = /^(\d{14})_(.+\.ts)$/;

/** Whether to overwrite the app's `file`: asked, or not without a terminal to ask in. */
const shouldOverwrite = async (file: string) => {
  if (!process.stdin.isTTY) {
    return false;
  }
  const answer = await confirm({ message: `Overwrite ${file}?`, initialValue: false });
  if (isCancel(answer)) {
    cancel('Cancelled');
    process.exit(0);
  }
  return answer;
};

/** Writes the playground's `file` into the app at `root`, asking before it overwrites one the app has. */
const copyFile = async (root: string, file: string) => {
  const target = path.join(root, file);
  const exists = fs.existsSync(target);
  if (exists && !(await shouldOverwrite(file))) {
    log.step(`Kept ${file}`);
    return;
  }
  const content = await loadFile(file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
  log.step(`${exists ? 'Replaced' : 'Created'} ${file}`);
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
      log.step(`Kept ${path.join(directory, existing)}`);
      continue;
    }
    const content = await loadFile(file);
    const name = path.join(directory, `${timestamp(new Date(now + index * 1000))}_${description}`);
    fs.mkdirSync(path.join(root, directory), { recursive: true });
    fs.writeFileSync(path.join(root, name), content);
    log.step(`Created ${name}`);
  }
};

/** Registers the scaffold `name` in the app's `resources.ts`, as the playground's does; creates it if there is none. */
const register = async (root: string, name: string, scaffold: Scaffold) => {
  const target = path.join(root, RESOURCES_FILE);
  const exists = fs.existsSync(target);
  const current = exists ? fs.readFileSync(target, 'utf8') : undefined;
  if (current !== undefined && isRegistered(current, name)) {
    log.step(`Kept ${RESOURCES_FILE}: it registers ${name}`);
    return;
  }
  const registration = extractRegistration(await loadFile(RESOURCES_FILE), name, scaffold);
  const content = current === undefined ? createResources(registration) : addRegistration(current, registration);
  fs.writeFileSync(target, content);
  log.step(`${exists ? 'Updated' : 'Created'} ${RESOURCES_FILE}: registers ${name}`);
};

/** Warns of the thumbnails the scaffold uses that the app's `thumbnails.ts` doesn't seem to define. */
const checkThumbnails = (root: string, { thumbnails }: Scaffold) => {
  if (thumbnails.length === 0) {
    return;
  }
  const target = path.join(root, THUMBNAILS_FILE);
  const source = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  const missing = thumbnails.filter((name) => {
    return !new RegExp(`\\b${name}\\s*:`).test(source);
  });
  if (missing.length > 0) {
    log.warn(`Define the thumbnails it uses in ${THUMBNAILS_FILE}: ${missing.join(', ')}`);
  }
};

/** Adds the scaffold `name` to the app at `root`. */
export const applyScaffold = async (root: string, name: string, scaffold: Scaffold) => {
  const { migrations, resource, routes } = scaffold.files;
  await copyMigrations(root, migrations);
  for (const file of [...resource, ...routes]) {
    await copyFile(root, file);
  }
  await register(root, name, scaffold);
  checkThumbnails(root, scaffold);
};
