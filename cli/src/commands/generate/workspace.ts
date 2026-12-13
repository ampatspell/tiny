// What a generator writes the app's files with: as sv's add-ons do, an edit (an sv-utils transform, mostly) of a file's
// content, written with only the lines it changed; and a template's files copied in, its migrations timestamped now.
import { confirm } from '@clack/prompts';
import { minimizeDiff, type TransformFn } from '@sveltejs/sv-utils';
import path from 'node:path';
import { hasAppFile, keptAppFile, readAppFile, writeAppFile } from '../../files.js';
import { findMigration, migrationFile } from '../../migrations.js';
import { orExit } from '../../prompts.js';
import { isMigration, templateFiles, type TemplateFile } from './templates.js';

/** How `file()` logs the file. */
export type FileOptions = {
  /** Said after the file's name when it's written, e.g. `: registers galleries`. */
  note?: string;
  /** Said after its name when it's kept, e.g. `: it registers galleries`. */
  kept?: string;
};

/** Whether to overwrite the app's `file`: asked, or not without a terminal to ask in. */
const shouldOverwrite = async (file: string) => {
  if (!process.stdin.isTTY) {
    return false;
  }
  return orExit(await confirm({ message: `Overwrite ${file}?`, initialValue: false }));
};

/** The app at `root`'s files, as generators write them. */
export const createWorkspace = (root: string) => {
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
   * Writes `files`, migrations, into the app, timestamped now (in order, a second apart) so they run after its own.
   * One the app already has (by description) is kept.
   */
  const copyMigrations = (files: TemplateFile[]) => {
    const now = Date.now();
    for (const [index, { path: name, content }] of files.entries()) {
      const description = path.posix.basename(name, '.ts');
      const existing = findMigration(root, description);
      if (existing) {
        keptAppFile(existing);
        continue;
      }
      const target = migrationFile(description, new Date(now + index * 1000));
      writeAppFile(root, target, content);
      migrations.push(target);
    }
  };

  /**
   * Copies the template `template`'s files into the app, named `name`: its migrations first, timestamped now; then the
   * rest, asking before it overwrites one the app has.
   */
  const copy = async (template: string, name?: string) => {
    const files = templateFiles(template, name);
    copyMigrations(files.filter(isMigration));
    for (const each of files) {
      if (isMigration(each)) {
        continue;
      }
      if (hasAppFile(root, each.path) && !(await shouldOverwrite(each.path))) {
        keptAppFile(each.path);
        continue;
      }
      writeAppFile(root, each.path, each.content, { updated: 'Replaced' });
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
