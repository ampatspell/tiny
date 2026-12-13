// A scaffold's entry in `src/tiny/resources.ts`: taken from the playground's, added to the app's. Both are parsed
// with ts-morph to find what to take and where to add it; the app's is edited at those places, so it keeps its
// formatting.
import { Node, SyntaxKind, type CallExpression, type SourceFile } from 'ts-morph';
import { RESOURCES_FILE } from '../../paths.js';
import { text } from '../../utils.js';
import {
  addBindingElement,
  addElement,
  addMissingImports,
  importsOf,
  isCallTo,
  namesOf,
  parse as parseSource,
} from '../../source.js';
import type { ResourceScaffold } from './schema.js';

/** What a scaffold adds to `resources.ts`: the imports it needs and its entry, `list('name', { … })` or `emails({ list })`. */
export type Registration = ReturnType<typeof extractRegistration>;

const parse = (source: string) => {
  return parseSource(RESOURCES_FILE, source);
};

/**
 * The resource `name`'s entry: `single('name', …)` or `list('name', …)`; or, for one the backend defines, a call to
 * its function of that name in `defineResources`' array, such as `emails({ list })`.
 */
const findEntry = (file: SourceFile, name: string) => {
  return file.getDescendantsOfKind(SyntaxKind.CallExpression).find((call) => {
    const [first] = call.getArguments();
    const isInArray = Node.isArrayLiteralExpression(call.getParent());
    const isNamed = Node.isStringLiteral(first) && first.getLiteralValue() === name;
    return ((isCallTo(call, 'single') || isCallTo(call, 'list')) && isNamed) || (isCallTo(call, name) && isInArray);
  });
};

/** `defineResources(({ list, single }) => [ … ])`: what it takes, and its array of resources. */
const findDefine = (file: SourceFile) => {
  const call = file.getDescendantsOfKind(SyntaxKind.CallExpression).find((each) => {
    return isCallTo(each, 'defineResources');
  });
  const [fn] = call?.getArguments() ?? [];
  if (!Node.isArrowFunction(fn)) {
    throw new Error(`Couldn't find \`defineResources(({ … }) => [ … ])\` in ${RESOURCES_FILE}`);
  }
  let body: Node = fn.getBody();
  while (Node.isParenthesizedExpression(body)) {
    body = body.getExpression();
  }
  if (!Node.isArrayLiteralExpression(body)) {
    throw new Error(`${RESOURCES_FILE}'s \`defineResources\` doesn't return its resources as an array: \`=> [ … ]\``);
  }
  const [parameter] = fn.getParameters();
  const pattern = parameter?.getNameNode();
  if (pattern !== undefined && !Node.isObjectBindingPattern(pattern)) {
    throw new Error(`${RESOURCES_FILE}'s \`defineResources\` doesn't destructure what it's handed: \`({ list }) =>\``);
  }
  return { fn, pattern, array: body };
};

/** `entry`'s text without its `isHidden`, which keeps it out of the playground's sidebar. */
const visible = (entry: CallExpression) => {
  const options = entry.getArguments()[1];
  if (Node.isObjectLiteralExpression(options)) {
    options.getProperty('isHidden')?.remove();
  }
  return entry.getText();
};

/**
 * The scaffold `name`'s registration in the playground's `resources.ts`: its entry, without the `isHidden` that keeps
 * it out of the playground's sidebar, and the imports of its own files (`./resources/<name>/…`), its icon and what
 * else its entry uses (such as `asAction` and `resolve` for its `frontend`, or `emails` for `emails({ list })`).
 */
export const extractRegistration = (
  source: string,
  name: string,
  { kind, register }: Pick<ResourceScaffold, 'kind' | 'register'>,
) => {
  const file = parse(source);
  const entry = findEntry(file, name);
  if (!entry) {
    throw new Error(`The playground's ${RESOURCES_FILE} doesn't register ${name}`);
  }
  const used = new Set(
    entry.getDescendantsOfKind(SyntaxKind.Identifier).map((identifier) => {
      return identifier.getText();
    }),
  );
  const imports = importsOf(file)
    .filter(({ node, from }) => {
      return (
        from.startsWith(`./resources/${name}/`) ||
        from === register.icon ||
        namesOf(node).some((each) => {
          return used.has(each);
        })
      );
    })
    .map(({ node }) => {
      return node.getText();
    });
  return {
    /** `single` or `list`: what `defineResources` hands it. */
    kind,
    /** Its import declarations, as written in the playground's: its own files', its icon's and its entry's others. */
    imports,
    /** Its entry, as written in the playground's, less its `isHidden`. */
    entry: visible(entry),
  };
};

/** Whether the app's `resources.ts` already registers `name`. */
export const isRegistered = (source: string, name: string) => {
  return findEntry(parse(source), name) !== undefined;
};

/** A new `resources.ts` with only `registration`. */
export const createResources = ({ kind, imports, entry }: Registration) => {
  // At the template's own indentation, so `text` leaves the entry's lines as they are
  const item = `  ${entry},`;
  const resources = text`
    import { defineResources } from '@ampatspell/tiny/resources/define';
    ${imports.join('\n')}

    export default defineResources(({ ${kind} }) => [
    ${item}
    ]);
  `;
  return `${resources}\n`;
};

/** Takes `kind` from what `defineResources` hands it, if it doesn't yet. */
const addKind = (file: SourceFile, kind: Registration['kind']) => {
  const { fn, pattern } = findDefine(file);
  if (!pattern) {
    // `() => [ … ]`
    fn.addParameter({ name: `{ ${kind} }` });
    return;
  }
  const names = pattern.getElements().map((element) => {
    return element.getName();
  });
  if (!names.includes(kind)) {
    addBindingElement(pattern, kind);
  }
};

/**
 * The app's `resources.ts` with `registration` added: its imports after the last import, its entry last in
 * `defineResources`' array, and its kind taken from what `defineResources` hands it.
 */
export const addRegistration = (source: string, { kind, imports, entry }: Registration) => {
  const file = parse(source);
  // Each edit finds its nodes again: an edit forgets those found before it
  addElement(findDefine(file).array, entry);
  addKind(file, kind);
  addMissingImports(file, imports);
  return file.getFullText();
};
