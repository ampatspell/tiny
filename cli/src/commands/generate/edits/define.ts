// What a template registers in the app's `resources.ts` or `emails.ts`: a file of its own, `defineX(() => ({ … }))` with
// one entry, whose entry and imports are added to the app's as they are written in it. Parsed with sv-utils; edited as
// text, so the app's file keeps its formatting.
import type { AstTypes } from '@sveltejs/sv-utils';
import path from 'node:path';
import { hasAppFile, readAppFile } from '../../../files.js';
import { findMigration } from '../../../migrations.js';
import { EMAILS_FILE, RESOURCES_FILE } from '../../../paths.js';
import { readTemplate, templateFiles } from '../templates.js';
import type { Workspace } from '../workspace.js';
import { findCall, keyOf } from './ast.js';
import { appendItem, applyEdits, importEdits, parseSource, type Source } from './source.js';

/** A file that defines what it holds by name: `defineResources(() => ({ … }))` in `resources.ts`. */
export type Define = {
  /** The function: `defineResources` or `defineEmails`. */
  name: string;
  /** The app's file: `src/tiny/resources.ts`. A template's entry is in its own of the same name, `resources.ts`. */
  file: string;
};

/** The app's emails, in its `emails.ts`. */
export const EMAILS: Define = { name: 'defineEmails', file: EMAILS_FILE };

/** The app's resources, in its `resources.ts`. */
export const RESOURCES: Define = { name: 'defineResources', file: RESOURCES_FILE };

/** `define.name(() => ({ … }))`'s object, by its entries' names, in `program`. */
const findDefine = (program: AstTypes.Program, define: Define) => {
  const call = findCall(program, define.name);
  const [fn] = call?.arguments ?? [];
  if (fn?.type !== 'ArrowFunctionExpression') {
    throw new Error(`Couldn't find \`${define.name}(() => ({ … }))\` in ${define.file}`);
  }
  if (fn.body.type !== 'ObjectExpression') {
    throw new Error(`${define.file}'s \`${define.name}\` doesn't return an object: \`=> ({ … })\``);
  }
  return fn.body;
};

/** The entry named `name` in `define`'s object, if `source` has one. */
const findEntry = (source: Source, define: Define, name: string) => {
  return findDefine(source.ast, define).properties.find((property) => {
    return keyOf(property) === name;
  });
};

/** Whether the app at `root` has the entry `name` in its `define.file`. */
export const hasEntry = (root: string, define: Define, name: string) => {
  const content = readAppFile(root, define.file);
  return content !== undefined && findEntry(parseSource(content), define, name) !== undefined;
};

/**
 * Throws if the app at `root` already has what `template`, named `name`, adds: its entry in `define.file`, one of its
 * files, or its migration.
 */
export const checkFree = (root: string, define: Define, template: string, name: string) => {
  if (hasEntry(root, define, name)) {
    throw new Error(`${define.file} already defines ${name}`);
  }
  for (const file of templateFiles(template, name)) {
    if (file.migration !== undefined) {
      const existing = findMigration(root, file.migration);
      if (existing) {
        throw new Error(`${existing} already creates the ${name} table`);
      }
    } else if (hasAppFile(root, file.path)) {
      throw new Error(`${file.path} already exists`);
    }
  }
};

/**
 * Adds the entry of `template`, named `name` if it's given one, else as the template, to the app's `define.file`, last,
 * and the imports it needs (merged into the app's: `list` beside its `defineResources`), as the template writes them.
 * Without the file, the template's itself. A list's items are called `item`. Kept if the app already has the entry.
 */
export const addEntry = (workspace: Workspace, define: Define, template: string, name?: string, item?: string) => {
  const key = name ?? template;
  const text = readTemplate(template, path.posix.basename(define.file), name, item);
  const parsed = parseSource(text);
  const entry = findEntry(parsed, define, key);
  if (!entry) {
    throw new Error(`The template ${template} doesn't define ${key}`);
  }
  const edit = (content: string) => {
    if (content.trim() === '') {
      return text;
    }
    const source = parseSource(content);
    if (findEntry(source, define, key)) {
      return false;
    }
    const object = findDefine(source.ast, define);
    return applyEdits(content, [
      appendItem(source, object, object.properties, { template: parsed, node: entry }, true),
      ...importEdits(source, parsed),
    ]);
  };
  workspace.file(define.file, edit, { note: `: defines ${key}`, kept: `: it defines ${key}` });
};
