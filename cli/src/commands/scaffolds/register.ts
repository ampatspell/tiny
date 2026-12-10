// A scaffold's entry in `src/tiny/resources.ts`: taken from the playground's, added to the app's. Both are parsed
// with TypeScript to find what to take and where to add it; the app's is edited at those places, so it keeps its
// formatting.
import ts from 'typescript';
import type { Scaffold } from './schema.js';

/** Where an app registers its resources. */
export const RESOURCES_FILE = 'src/tiny/resources.ts';

/** What a scaffold adds to `resources.ts`: the imports it needs and its entry, `list('name', { … })`. */
export interface Registration {
  /** `single` or `list`: what `defineResources` hands it. */
  kind: Scaffold['kind'];
  /** Its import declarations, as written in the playground's. */
  imports: string[];
  /** Its entry, as written in the playground's. */
  entry: string;
}

/** Text to insert at `at` in a source. */
interface Insertion {
  at: number;
  text: string;
}

const parse = (source: string) => {
  return ts.createSourceFile(RESOURCES_FILE, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
};

/** The first node in `file` that `test` accepts, depth first. */
const find = <T extends ts.Node>(file: ts.SourceFile, test: (node: ts.Node) => node is T) => {
  const visit = (node: ts.Node): T | undefined => {
    if (test(node)) {
      return node;
    }
    return ts.forEachChild(node, visit);
  };
  return visit(file);
};

/** The import declarations of `file`, with the module each imports from. */
const importsOf = (file: ts.SourceFile) => {
  return file.statements.filter(ts.isImportDeclaration).map((node) => {
    return { node, from: (node.moduleSpecifier as ts.StringLiteral).text };
  });
};

/** The resource `name`'s entry: `single('name', …)` or `list('name', …)`. */
const findEntry = (file: ts.SourceFile, name: string) => {
  return find(file, (node): node is ts.CallExpression => {
    if (!ts.isCallExpression(node) || !ts.isIdentifier(node.expression)) {
      return false;
    }
    const [first] = node.arguments;
    return (
      ['single', 'list'].includes(node.expression.text) &&
      first !== undefined &&
      ts.isStringLiteral(first) &&
      first.text === name
    );
  });
};

/** `defineResources(({ list, single }) => [ … ])`: what it takes, and its array of resources. */
const findDefine = (file: ts.SourceFile) => {
  const call = find(file, (node): node is ts.CallExpression => {
    return ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'defineResources';
  });
  const [fn] = call?.arguments ?? [];
  if (fn === undefined || !ts.isArrowFunction(fn)) {
    throw new Error(`Couldn't find \`defineResources(({ … }) => [ … ])\` in ${RESOURCES_FILE}`);
  }
  let body: ts.Node = fn.body;
  while (ts.isParenthesizedExpression(body)) {
    body = body.expression;
  }
  if (!ts.isArrayLiteralExpression(body)) {
    throw new Error(`${RESOURCES_FILE}'s \`defineResources\` doesn't return its resources as an array: \`=> [ … ]\``);
  }
  const [parameter] = fn.parameters;
  if (parameter !== undefined && !ts.isObjectBindingPattern(parameter.name)) {
    throw new Error(`${RESOURCES_FILE}'s \`defineResources\` doesn't destructure what it's handed: \`({ list }) =>\``);
  }
  return { fn, parameter, array: body };
};

/** Applies `insertions` to `source`, from the last place to the first so the earlier ones keep their places. */
const insert = (source: string, insertions: Insertion[]) => {
  return [...insertions]
    .sort((a, b) => {
      return b.at - a.at;
    })
    .reduce((result, { at, text }) => {
      return `${result.slice(0, at)}${text}${result.slice(at)}`;
    }, source);
};

/**
 * The scaffold `name`'s registration in the playground's `resources.ts`: its entry, and the imports of its own files
 * (`./resources/<name>/…`) and its icon.
 */
export const extractRegistration = (source: string, name: string, { kind, register }: Scaffold): Registration => {
  const file = parse(source);
  const entry = findEntry(file, name);
  if (!entry) {
    throw new Error(`The playground's ${RESOURCES_FILE} doesn't register ${name}`);
  }
  const imports = importsOf(file)
    .filter(({ from }) => {
      return from.startsWith(`./resources/${name}/`) || from === register.icon;
    })
    .map(({ node }) => {
      return node.getText(file);
    });
  return { kind, imports, entry: entry.getText(file) };
};

/** Whether the app's `resources.ts` already registers `name`. */
export const isRegistered = (source: string, name: string) => {
  return findEntry(parse(source), name) !== undefined;
};

/** A new `resources.ts` with only `registration`. */
export const createResources = ({ kind, imports, entry }: Registration) => {
  return [
    "import { defineResources } from '@tiny/backend/resources/define';",
    ...imports,
    '',
    `export default defineResources(({ ${kind} }) => [`,
    `  ${entry},`,
    ']);',
    '',
  ].join('\n');
};

/** Adds `entry` last in `array`, indented as the entries before it, with a trailing comma. */
const entryInsertion = (file: ts.SourceFile, array: ts.ArrayLiteralExpression, entry: string): Insertion => {
  const { elements } = array;
  const last = elements.at(-1);
  if (!last) {
    return { at: array.getStart(file) + 1, text: `\n  ${entry},\n` };
  }
  const indent = ' '.repeat(file.getLineAndCharacterOfPosition(last.getStart(file)).character);
  if (elements.hasTrailingComma) {
    return { at: file.text.indexOf(',', last.end) + 1, text: `\n${indent}${entry},` };
  }
  return { at: last.end, text: `,\n${indent}${entry},` };
};

/** Takes `kind` from what `defineResources` hands it, if it doesn't yet. */
const kindInsertion = (
  file: ts.SourceFile,
  fn: ts.ArrowFunction,
  parameter: ts.ParameterDeclaration | undefined,
  kind: Registration['kind'],
): Insertion | undefined => {
  if (!parameter) {
    // `() => [ … ]`: a parameter, in its parentheses
    const open = file.text.indexOf('(', fn.getStart(file));
    return { at: open + 1, text: `{ ${kind} }` };
  }
  const pattern = parameter.name as ts.ObjectBindingPattern;
  const names = pattern.elements.map((element) => {
    return element.name.getText(file);
  });
  if (names.includes(kind)) {
    return undefined;
  }
  const last = pattern.elements.at(-1);
  if (!last) {
    return { at: pattern.getStart(file) + 1, text: ` ${kind} ` };
  }
  return { at: last.end, text: `, ${kind}` };
};

/** Adds the imports the app doesn't have yet (by the module they're from) after its last import. */
const importsInsertion = (file: ts.SourceFile, imports: string[]): Insertion | undefined => {
  const existing = importsOf(file);
  const added = imports.filter((statement) => {
    const [declaration] = importsOf(parse(statement));
    return !existing.some(({ from }) => {
      return from === declaration?.from;
    });
  });
  if (added.length === 0) {
    return undefined;
  }
  const last = existing.at(-1);
  if (!last) {
    return { at: 0, text: `${added.join('\n')}\n` };
  }
  return { at: last.node.end, text: `\n${added.join('\n')}` };
};

/**
 * The app's `resources.ts` with `registration` added: its imports after the last import, its entry last in
 * `defineResources`' array, and its kind taken from what `defineResources` hands it.
 */
export const addRegistration = (source: string, { kind, imports, entry }: Registration) => {
  const file = parse(source);
  const { fn, parameter, array } = findDefine(file);
  const insertions = [
    entryInsertion(file, array, entry),
    kindInsertion(file, fn, parameter, kind),
    importsInsertion(file, imports),
  ].filter((each): each is Insertion => {
    return each !== undefined;
  });
  return insert(source, insertions);
};
