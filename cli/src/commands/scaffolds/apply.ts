// Applying a scaffold to the app: its files, migrations, registration and thumbnails; its generator; or those it's
// made of.
import { confirm, log } from '@clack/prompts';
import fs from 'node:fs';
import path from 'node:path';
import { keptAppFile, hasAppFile, readAppFile, writeAppFile } from '../../files.js';
import { RESOURCES_FILE, THUMBNAILS_FILE } from '../../paths.js';
import { orExit } from '../../prompts.js';
import { generate } from './generators/index.js';
import { loadFile } from './github.js';
import { addRegistration, createResources, extractRegistration, isRegistered } from './register.js';
import { fileEntry, isMigration, type FileEntry, type Files, type ResourceScaffold, type Scaffold } from './schema.js';

/** `<timestamp>_<description>.ts`, as `tiny migration` names them. */
const MIGRATION = /^(\d{14})_(.+\.ts)$/;

/** Whether to overwrite the app's `file`: asked, or not without a terminal to ask in. */
const shouldOverwrite = async (file: string) => {
  if (!process.stdin.isTTY) {
    return false;
  }
  return orExit(await confirm({ message: `Overwrite ${file}?`, initialValue: false }));
};

/** Writes the playground's `entry` into the app at `root`, asking before it overwrites one the app has. */
const copyFile = async (root: string, entry: FileEntry) => {
  const { from, to } = fileEntry(entry);
  if (hasAppFile(root, to) && !(await shouldOverwrite(to))) {
    keptAppFile(to);
    return;
  }
  writeAppFile(root, to, await loadFile(from), { updated: 'Replaced' });
};

/** A migration timestamp, as `tiny migration`'s: `date` in UTC, to the second. */
const timestamp = (date: Date) => {
  return date.toISOString().replace(/\D/g, '').slice(0, 14);
};

/**
 * Writes the playground's migrations into the app, timestamped now (in order, a second apart) so they run after the
 * app's own. One the app already has (by description) is kept.
 */
const copyMigrations = async (root: string, entries: FileEntry[]) => {
  const now = Date.now();
  for (const [index, entry] of entries.entries()) {
    const { from, to } = fileEntry(entry);
    const directory = path.dirname(to);
    const match = MIGRATION.exec(path.basename(from));
    if (!match) {
      throw new Error(`${from} isn't named as a migration: <timestamp>_<description>.ts`);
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
    writeAppFile(root, name, await loadFile(from));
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
const checkThumbnails = (root: string, thumbnails: string[] = []) => {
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

/** Copies `files` into the app at `root`: its migrations first, timestamped now; then the rest as they are. */
const copyFiles = async (root: string, files: Files) => {
  await copyMigrations(root, files.filter(isMigration));
  for (const entry of files) {
    if (!isMigration(entry)) {
      await copyFile(root, entry);
    }
  }
};

/**
 * Adds the scaffold `name` to the app at `root`: a resource's files and registration, a files scaffold's files, what a
 * generate scaffold's generator writes, or a compound scaffold's scaffolds in order.
 */
export const applyScaffold = async (root: string, name: string, scaffold: Scaffold): Promise<void> => {
  switch (scaffold.kind) {
    case 'single':
    case 'list': {
      await copyFiles(root, scaffold.files);
      await register(root, name, scaffold);
      checkThumbnails(root, scaffold.thumbnails);
      return;
    }
    case 'files': {
      await copyFiles(root, scaffold.files);
      checkThumbnails(root, scaffold.thumbnails);
      return;
    }
    case 'generate': {
      await generate(root, scaffold.generator);
      return;
    }
    case 'compound': {
      for (const [each, nested] of Object.entries(scaffold.scaffolds)) {
        await applyScaffold(root, each, nested);
      }
      return;
    }
  }
};
