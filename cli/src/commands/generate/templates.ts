// The CLI's templates, in `cli/templates`, shipped with it: each a folder of `files`, copied into the app as they are
// laid out, and of what a generator merges into the app's files (such as a resource's `resources.ts`). `__name__` and
// `__Name__`, in their paths and contents, are the name a generator is given, and `__Item__`, `__an_item__` and
// `__An_item__`, in their contents, what one of its items is called.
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

/** `item` in a sentence, after its article: `post` → `a post`, `journalItem` → `a journal item`. */
export const withArticle = (item: string) => {
  const words = item.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);
  // As it sounds: an image, but a user
  const isVowel = /^[aeiou]/.test(words) && !/^(eu|uni|us)/.test(words);
  return `${isVowel ? 'an' : 'a'} ${words}`;
};

/** `text` with its names replaced by `name` and `item`; those that aren't given are left as they are. */
const render = (text: string, name: string | undefined, item?: string) => {
  if (name !== undefined) {
    text = text.replaceAll('__name__', name).replaceAll('__Name__', capitalize(name));
  }
  if (item !== undefined) {
    const sentence = withArticle(item);
    text = text
      .replaceAll('__Item__', capitalize(item))
      .replaceAll('__an_item__', sentence)
      .replaceAll('__An_item__', capitalize(sentence));
  }
  return text;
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

/** The template `template`'s `file` (relative to its folder), its names replaced by `name` and `item`. */
export const readTemplate = (template: string, file: string, name?: string, item?: string) => {
  return render(fs.readFileSync(path.join(TEMPLATES_DIR, template, file), 'utf8'), name, item);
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
 * The template `template`'s files, their paths and contents with their names replaced by `name`, and their
 * contents' by `item`, sorted. None if it has no `files`, as a resource the backend defines.
 */
export const templateFiles = (template: string, name?: string, item?: string) => {
  const directory = templateDirectory(template);
  if (!fs.existsSync(directory)) {
    return [];
  }
  return walk(directory)
    .sort()
    .map((file): TemplateFile => {
      const target = render(file, name);
      const content = render(fs.readFileSync(path.join(directory, file), 'utf8'), name, item);
      const isMigration = path.posix.dirname(target) === MIGRATIONS_DIR;
      return { path: target, content, migration: isMigration ? path.posix.basename(target, '.ts') : undefined };
    });
};
