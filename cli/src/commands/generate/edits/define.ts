// What a template registers in the app's `resources.ts` or `config.ts`: a file of its own, `defineX(() => ({ … }))` with
// one entry, found wherever it is in the file, whose entry and imports are added to the app's as they are written in it. Parsed with sv-utils; edited as
// text, so the app's file keeps its formatting.
import type { AstTypes } from '@sveltejs/sv-utils';
import { findCall, keyOf } from './ast.js';
import { appendItem, applyEdits, importEdits, parseSource, type Source } from './source.js';

/** A file that defines what it holds by name: `defineResources(() => ({ … }))` in `resources.ts`. */
export type Define = {
  /** The function: `defineResources` or `defineEmails`. */
  name: string;
  /** The app's file, for errors: `src/tiny/resources.ts`. */
  file: string;
};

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

/** Whether the app's `text`, its `define.file`, has the entry `name`. */
export const isDefined = (text: string, define: Define, name: string) => {
  return findEntry(parseSource(text), define, name) !== undefined;
};

/**
 * An edit of the app's `define.file` that adds `template`'s entry, named `name`, last, and the imports it needs
 * (merged into the app's: `list` beside its `defineResources`), as the template writes them. Without the file,
 * `template` itself. Kept if the app already has the entry.
 */
export const addDefined = (define: Define, template: string, name: string) => {
  const parsed = parseSource(template);
  const entry = findEntry(parsed, define, name);
  if (!entry) {
    throw new Error(`The template doesn't define ${name}`);
  }
  return (content: string) => {
    if (content.trim() === '') {
      return template;
    }
    const source = parseSource(content);
    if (findEntry(source, define, name)) {
      return false;
    }
    const object = findDefine(source.ast, define);
    return applyEdits(content, [
      appendItem(source, object, object.properties, { template: parsed, node: entry }, true),
      ...importEdits(source, parsed),
    ]);
  };
};
