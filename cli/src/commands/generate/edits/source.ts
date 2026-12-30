// Editing a script as text, where sv-utils' parser says: what's added is inserted as written, so the rest of the file
// keeps its formatting (sv-utils' `transforms.script` would print the AST again, reformatting what it touches).
import { parse, type AstTypes } from '@sveltejs/sv-utils';
import { importsOf } from './ast.js';

type Node = AstTypes.Node;
type ImportDeclaration = AstTypes.ImportDeclaration;

/** A script, parsed: its text, and its AST, whose nodes' offsets are in the text through `span()`. */
export type Source = ReturnType<typeof parseSource>;

/** `text`, parsed with sv-utils. */
export const parseSource = (text: string) => {
  const { ast } = parse.script(text);
  // sv-utils parses a script inside a `<script>` tag: its offsets are the tag's longer, the program's start
  const base = (ast as unknown as { start: number }).start;
  return { text, ast, base };
};

/** Where `node` is in `source`'s text: from `start` to `end`. */
export const span = (source: Source, node: Node) => {
  const { start, end } = node as unknown as { start: number; end: number };
  return { start: start - source.base, end: end - source.base };
};

/** `node`'s text, as written. */
export const textOf = (source: Source, node: Node) => {
  const { start, end } = span(source, node);
  return source.text.slice(start, end);
};

/** A change of a script's text: from `start` to `end` (the same, to insert) replaced by `text`. */
export type TextEdit = { start: number; end: number; text: string };

/** `text` with `edits` made, each at its place in `text` as it was: those at one place in their order. */
export const applyEdits = (text: string, edits: TextEdit[]) => {
  const sorted = edits
    .map((edit, index) => ({ edit, index }))
    .sort((a, b) => b.edit.start - a.edit.start || b.index - a.index);
  return sorted.reduce((result, { edit }) => {
    return `${result.slice(0, edit.start)}${edit.text}${result.slice(edit.end)}`;
  }, text);
};

/** The line `offset` is on, from 0. */
export const lineAt = (text: string, offset: number) => {
  return text.slice(0, offset).split('\n').length - 1;
};

/** The whitespace the line `offset` is on starts with. */
export const indentAt = (text: string, offset: number) => {
  const start = text.lastIndexOf('\n', offset - 1) + 1;
  return /^[ \t]*/.exec(text.slice(start))?.[0] ?? '';
};

/** One level of `text`'s indentation: a tab if its lines start with one, else two spaces. */
const indentUnit = (text: string) => {
  return /^\t/m.test(text) ? '\t' : '  ';
};

/**
 * `text`, written at `from`'s indentation (one of its lines but the first), at `to`'s instead: each line after the
 * first moved as much; two spaces a level made `unit`'s.
 */
const reindent = (text: string, from: string, to: string, unit: string) => {
  const [first, ...rest] = text.split('\n');
  const lines = rest.map((line) => {
    const relative = line.startsWith(from) ? line.slice(from.length) : line.trimStart();
    const levels = /^(?: {2})*/.exec(relative)?.[0] ?? '';
    return `${to}${unit.repeat(levels.length / 2)}${relative.slice(levels.length)}`;
  });
  return [first, ...lines].join('\n');
};

/**
 * The edit that adds `item` (written in `template` at `node`'s place) last in `parent`, whose items are `items`: on its
 * own line, indented as the one before, if they are on their own lines (or, if it's the first, when `isMultiline`);
 * keeping a trailing comma.
 */
export const appendItem = (
  source: Source,
  parent: Node,
  items: Node[],
  item: { template: Source; node: Node },
  isMultiline = false,
): TextEdit => {
  const { text } = source;
  const unit = indentUnit(text);
  const written = span(item.template, item.node);
  const from = indentAt(item.template.text, written.start);
  const last = items.at(-1);
  if (!last) {
    const open = span(source, parent).start + 1;
    const indent = indentAt(text, open);
    if (!isMultiline) {
      return { start: open, end: open, text: ` ${reindent(textOf(item.template, item.node), from, indent, unit)} ` };
    }
    const value = reindent(textOf(item.template, item.node), from, `${indent}${unit}`, unit);
    return { start: open, end: open, text: `\n${indent}${unit}${value},\n${indent}` };
  }
  const end = span(source, last).end;
  const comma = /^\s*,/.exec(text.slice(end));
  const at = comma ? end + comma[0].length : end;
  if (isMultiline || lineAt(text, span(source, parent).start) !== lineAt(text, span(source, last).start)) {
    const indent = indentAt(text, span(source, last).start);
    const value = reindent(textOf(item.template, item.node), from, indent, unit);
    return { start: at, end: at, text: comma ? `\n${indent}${value},` : `,\n${indent}${value}` };
  }
  const value = textOf(item.template, item.node);
  return { start: at, end: at, text: comma ? ` ${value},` : `, ${value}` };
};

/**
 * The edit that adds `item`, as `appendItem` does with `isMultiline`, but first in `parent`, before `items`: what they
 * define then takes its place, if it's a spread.
 */
export const prependItem = (
  source: Source,
  parent: Node,
  items: Node[],
  item: { template: Source; node: Node },
): TextEdit => {
  if (items.length === 0) {
    return appendItem(source, parent, items, item, true);
  }
  const { text } = source;
  const unit = indentUnit(text);
  const open = span(source, parent).start + 1;
  const indent = `${indentAt(text, open)}${unit}`;
  const from = indentAt(item.template.text, span(item.template, item.node).start);
  const value = reindent(textOf(item.template, item.node), from, indent, unit);
  return { start: open, end: open, text: `\n${indent}${value},` };
};

/** The property `text` (`key: value`), parsed: to add with `appendItem`. */
export const fragment = (text: string) => {
  const template = parseSource(`({ ${text} });`);
  const [statement] = template.ast.body;
  if (statement?.type !== 'ExpressionStatement' || statement.expression.type !== 'ObjectExpression') {
    throw new Error(`${text} isn't a property`);
  }
  return { template, node: statement.expression.properties[0] };
};

/** The names an import declaration brings in: its default, its namespace and its named imports (as aliased). */
const namesOf = (declaration: ImportDeclaration) => {
  return declaration.specifiers.map((specifier) => {
    return specifier.local.name;
  });
};

/** Whether `declaration` imports only types: `import type { … }`. */
const isTypeOnly = (declaration: ImportDeclaration) => {
  return (declaration as { importKind?: string }).importKind === 'type';
};

/**
 * The edits that add to `source` what `template`'s imports bring in that it doesn't import yet, by name: named imports
 * to its import of the same module, if it has one with named imports; else the template's declaration, as written (or
 * less what's imported already), after its last import (or first if it has none).
 */
export const importEdits = (source: Source, template: Source) => {
  const existing = importsOf(source.ast);
  const imported = new Set(existing.flatMap(namesOf));
  const statements: string[] = [];
  const edits: TextEdit[] = [];
  for (const declaration of importsOf(template.ast)) {
    const missing = declaration.specifiers.filter((specifier) => {
      return !imported.has(specifier.local.name);
    });
    if (missing.length === 0) {
      continue;
    }
    for (const name of missing) {
      imported.add(name.local.name);
    }
    const named = missing.every((specifier) => specifier.type === 'ImportSpecifier');
    const same = existing.find((each) => {
      return (
        each.source.value === declaration.source.value &&
        isTypeOnly(each) === isTypeOnly(declaration) &&
        each.specifiers.some((specifier) => specifier.type === 'ImportSpecifier')
      );
    });
    if (same && named) {
      const last = same.specifiers.at(-1) as Node;
      const at = span(source, last).end;
      const names = missing.map((specifier) => textOf(template, specifier)).join(', ');
      edits.push({ start: at, end: at, text: `, ${names}` });
      continue;
    }
    if (missing.length === declaration.specifiers.length) {
      statements.push(textOf(template, declaration));
      continue;
    }
    const names = missing.map((specifier) => textOf(template, specifier)).join(', ');
    const type = isTypeOnly(declaration) ? 'type ' : '';
    statements.push(`import ${type}{ ${names} } from ${textOf(template, declaration.source)};`);
  }
  if (statements.length > 0) {
    const last = existing.at(-1);
    const at = last ? span(source, last).end : 0;
    const text = last ? `\n${statements.join('\n')}` : `${statements.join('\n')}\n`;
    edits.push({ start: at, end: at, text });
  }
  return edits;
};

/** `source`'s text with the imports `statements` (`import { a } from 'b';`) added, as `importEdits` adds them. */
export const addImports = (source: Source, statements: string[]) => {
  return applyEdits(source.text, importEdits(source, parseSource(statements.join('\n'))));
};

/** `source`'s text with `statement` added after its last import, a blank line between them; first if it has none. */
export const addAfterImports = (source: Source, statement: string) => {
  const last = importsOf(source.ast).at(-1);
  const at = last ? span(source, last).end : 0;
  const text = last ? `\n\n${statement}` : `${statement}\n\n`;
  return applyEdits(source.text, [{ start: at, end: at, text }]);
};
