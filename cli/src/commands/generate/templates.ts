// The CLI's templates, in `cli/templates`, shipped with it: each a folder of `files`, copied into the app as they are
// laid out, and of what a generator merges into the app's files (such as a resource's `resources.ts`). `__name__` and
// `__Name__`, in their paths and contents, are the name a generator is given.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MIGRATIONS_DIR } from '../../paths.js';

/** `cli/templates`: beside `src` and `dist`, two folders up from this one. */
const TEMPLATES_DIR = fileURLToPath(new URL('../../../templates', import.meta.url));

/** A template's files to copy, in its folder. */
const FILES_DIR = 'files';

/** `word` with its first letter upper case. */
export const capitalize = (word: string) => {
  return `${word[0].toUpperCase()}${word.slice(1)}`;
};

/** `text` with `__name__` and `__Name__` replaced by `name`; as it is without one. */
const render = (text: string, name: string | undefined) => {
  if (name === undefined) {
    return text;
  }
  return text.replaceAll('__name__', name).replaceAll('__Name__', capitalize(name));
};

/** The files in `directory` and its folders, relative to it, with `/`. */
const walk = (directory: string): string[] => {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      return walk(path.join(directory, entry.name)).map((file) => `${entry.name}/${file}`);
    }
    return [entry.name];
  });
};

/** The template `template`'s `file` (relative to its folder), its names replaced by `name`. */
export const readTemplate = (template: string, file: string, name?: string) => {
  return render(fs.readFileSync(path.join(TEMPLATES_DIR, template, file), 'utf8'), name);
};

/** Where the template `template`'s files are, to copy by hand. */
export const templateDirectory = (template: string) => {
  return path.join(TEMPLATES_DIR, template, FILES_DIR);
};

/** A file of a template's, as it's written into the app. */
export type TemplateFile = {
  /** Its path in the app. */
  path: string;
  content: string;
  /** Its description, if it's a migration: one in `src/tiny/migrations`, named `<description>.ts`. */
  migration: string | undefined;
};

/**
 * The template `template`'s files, their paths and contents with their names replaced by `name`, sorted. None if it
 * has no `files`, as a resource the backend defines.
 */
export const templateFiles = (template: string, name?: string) => {
  const directory = templateDirectory(template);
  if (!fs.existsSync(directory)) {
    return [];
  }
  return walk(directory)
    .sort()
    .map((file): TemplateFile => {
      const target = render(file, name);
      const content = render(fs.readFileSync(path.join(directory, file), 'utf8'), name);
      const isMigration = path.posix.dirname(target) === MIGRATIONS_DIR;
      return { path: target, content, migration: isMigration ? path.posix.basename(target, '.ts') : undefined };
    });
};
