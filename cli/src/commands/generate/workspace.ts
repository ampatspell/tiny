// What a generator writes the app's files with: as sv's add-ons do, an edit (an sv-utils transform, mostly) of a file's
// content, written with only the lines it changed; and a template's files copied in, its migrations timestamped now.
import { confirm, log } from '@clack/prompts';
import { minimizeDiff, type TransformFn } from '@sveltejs/sv-utils';
import path from 'node:path';
import { keptAppFile, readAppFile, writeAppFile } from '../../files.js';
import { findMigration, migrationFile } from '../../migrations.js';
import { orExit } from '../../prompts.js';
import { templateDirectory, templateFiles, type TemplateFile } from './templates.js';

/** How `file()` logs the file. */
export type FileOptions = {
  /** Said after the file's name when it's written, e.g. `: defines galleries`. */
  note?: string;
  /** Said after its name when it's kept, e.g. `: it defines galleries`. */
  kept?: string;
};

/** Whether to overwrite the app's `file`: asked, or not without a terminal to ask in. */
const shouldOverwrite = async (file: string) => {
  if (!process.stdin.isTTY) {
    return false;
  }
  return orExit(await confirm({ message: `Overwrite ${file}?`, initialValue: false }));
};

/** How a generator writes into the app. */
export type WorkspaceOptions = {
  /** Whether a template's files replace the app's, without asking. @default false */
  overwrite?: boolean;
};

/** The app at `root`'s files, as generators write them. */
export const createWorkspace = (root: string, { overwrite = false }: WorkspaceOptions = {}) => {
  /** The migrations written: `tiny generate` migrates and writes the types after a generator that wrote one. */
  const migrations: string[] = [];

  /**
   * Edits the app's `target` (its content `""` if it has none) with `edit`, and writes it with only the lines `edit`
   * changed, the rest as they were. Kept as it is if `edit` returns `false` or the same content. Whether it was
   * written.
   */
  const file = (target: string, edit: TransformFn, { note = '', kept = '' }: FileOptions = {}) => {
    const current = readAppFile(root, target);
    const edited = edit(current ?? '');
    if (edited === false || edited === (current ?? '')) {
      if (current !== undefined) {
        keptAppFile(target, kept);
      }
      return false;
    }
    writeAppFile(root, target, current === undefined ? edited : minimizeDiff(current, edited), { note });
    return true;
  };

  /**
   * Writes the migrations in `files` into the app, timestamped now (in order, a second apart) so they run after its
   * own. One the app already has (by description) is kept.
   */
  const copyMigrations = (files: TemplateFile[]) => {
    let time = Date.now();
    for (const { migration, content } of files) {
      if (migration === undefined) {
        continue;
      }
      const existing = findMigration(root, migration);
      if (existing) {
        keptAppFile(existing);
        continue;
      }
      const target = migrationFile(migration, new Date(time));
      time += 1000;
      writeAppFile(root, target, content);
      migrations.push(target);
    }
  };

  /**
   * Copies the template `template`'s files into the app, named `name`, its items `item`: its migrations first, timestamped now; then the
   * rest, asking before it overwrites one the app has with other content, unless it's to `overwrite` them. Without a
   * terminal to ask in, says which it kept, and how to get the template's.
   */
  const copy = async (template: string, name?: string, item?: string) => {
    const files = templateFiles(template, name, item);
    copyMigrations(files);
    const unasked: string[] = [];
    for (const each of files) {
      if (each.migration !== undefined) {
        continue;
      }
      const current = readAppFile(root, each.path);
      if (current === each.content) {
        keptAppFile(each.path);
        continue;
      }
      if (current !== undefined && !overwrite && !(await shouldOverwrite(each.path))) {
        keptAppFile(each.path);
        if (!process.stdin.isTTY) {
          unasked.push(each.path);
        }
        continue;
      }
      writeAppFile(root, each.path, each.content, { updated: 'Replaced' });
    }
    if (unasked.length > 0) {
      const directory = path.relative(root, templateDirectory(template));
      log.warn(
        [
          "Kept the app's own files, with no terminal to ask in:",
          ...unasked.map((file) => `  ${file}`),
          `To use tiny's, copy what you need from ${directory},`,
          "or run this again with --overwrite, which replaces them, the app's changes included",
        ].join('\n'),
      );
    }
  };

  /** Whether a migration was written. */
  const hasMigrations = () => {
    return migrations.length > 0;
  };

  return { root, file, copy, hasMigrations };
};

/** The app's files, as generators write them: `createWorkspace()`'s. */
export type Workspace = ReturnType<typeof createWorkspace>;
