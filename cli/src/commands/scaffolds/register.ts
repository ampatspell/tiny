// A scaffold's entry in `src/tiny/resources.ts`: taken from the playground's, added to the app's. Both are parsed
// with ts-morph to find what to take and where to add it; the app's is edited at those places, so it keeps its
// formatting.
import { Node, SyntaxKind, type PropertyAssignment, type SourceFile } from 'ts-morph';
import { RESOURCES_FILE } from '../../paths.js';
import { text } from '../../utils.js';
import {
  addMissingImports,
  addProperty,
  importsOf,
  isCallTo,
  keyOf,
  namesOf,
  parse as parseSource,
} from '../../source.js';
import type { ResourceScaffold } from './schema.js';

/** What a scaffold adds to `resources.ts`: the imports it needs and its entry, `name: list({ … })` or `emails: emails()`. */
export type Registration = ReturnType<typeof extractRegistration>;

/** Where `defineResources`, `list` and `single` are imported from. */
const DEFINE = '@ampatspell/tiny/resources/define';

const parse = (source: string) => {
  return parseSource(RESOURCES_FILE, source);
};

/** `defineResources(() => ({ … }))`'s object of resources, by their names. */
const findDefine = (file: SourceFile) => {
  const call = file.getDescendantsOfKind(SyntaxKind.CallExpression).find((each) => {
    return isCallTo(each, 'defineResources');
  });
  const [fn] = call?.getArguments() ?? [];
  if (!Node.isArrowFunction(fn)) {
    throw new Error(`Couldn't find \`defineResources(() => ({ … }))\` in ${RESOURCES_FILE}`);
  }
  let body: Node = fn.getBody();
  while (Node.isParenthesizedExpression(body)) {
    body = body.getExpression();
  }
  if (!Node.isObjectLiteralExpression(body)) {
    throw new Error(
      `${RESOURCES_FILE}'s \`defineResources\` doesn't return its resources as an object: \`=> ({ … })\``,
    );
  }
  return body;
};

/** The resource `name`'s entry: its property in `defineResources`' object, `name: list({ … })` or `emails: emails()`. */
const findEntry = (file: SourceFile, name: string) => {
  return findDefine(file)
    .getProperties()
    .find((property): property is PropertyAssignment => {
      return Node.isPropertyAssignment(property) && keyOf(property) === name;
    });
};

/**
 * `entry`'s call without its `isHidden`, which keeps it out of the playground's sidebar. Its options are its only
 * argument, which a resource the backend defines, such as `emails({ … })`, drops if `isHidden` was all of them.
 */
const visible = (entry: PropertyAssignment) => {
  const call = entry.getInitializer();
  if (!Node.isCallExpression(call)) {
    throw new Error(`The playground's ${RESOURCES_FILE} doesn't register ${keyOf(entry)} with a call`);
  }
  const isNamed = ['single', 'list'].some((name) => {
    return isCallTo(call, name);
  });
  const [options] = call.getArguments();
  if (Node.isObjectLiteralExpression(options)) {
    options.getProperty('isHidden')?.remove();
    if (options.getProperties().length === 0 && !isNamed) {
      call.removeArgument(options);
    }
  }
  return call.getText();
};

/**
 * The scaffold `name`'s registration in the playground's `resources.ts`: its entry's call, without the `isHidden` that keeps
 * it out of the playground's sidebar, and the imports of its own files (`./resources/<name>/…`), its icon and what
 * else its entry uses (such as `asAction` and `resolve` for its `frontend`, or `emails` for `emails()`), besides
 * `list` and `single`: its `kind`, if it uses it.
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
      // `list` and `single` are added to the app's own import of `defineResources`
      if (from === DEFINE) {
        return false;
      }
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
    /** Its name: its key in `defineResources`' object. */
    name,
    /** `single` or `list`, imported with `defineResources`; `undefined` if its entry doesn't use it, as `emails()`. */
    kind: used.has(kind) ? kind : undefined,
    /** Its import declarations, as written in the playground's: its own files', its icon's and its entry's others. */
    imports,
    /** Its entry's call, as written in the playground's, less its `isHidden`: `list({ … })` or `emails()`. */
    value: visible(entry),
  };
};

/** Whether the app's `resources.ts` already registers `name`. */
export const isRegistered = (source: string, name: string) => {
  return findEntry(parse(source), name) !== undefined;
};

/** A new `resources.ts` with only `registration`. */
export const createResources = ({ name, kind, imports, value }: Registration) => {
  // At the template's own indentation, so `text` leaves the entry's lines as they are
  const item = `  ${name}: ${value},`;
  const names = kind === undefined ? 'defineResources' : `defineResources, ${kind}`;
  const resources = text`
    import { ${names} } from '${DEFINE}';
    ${imports.join('\n')}

    export default defineResources(() => ({
    ${item}
    }));
  `;
  return `${resources}\n`;
};

/** Imports `kind` with `defineResources`, if the entry uses it and the app doesn't import it yet. */
const addKind = (file: SourceFile, kind: Registration['kind']) => {
  if (kind === undefined) {
    return;
  }
  const declaration = file.getImportDeclaration(DEFINE);
  if (!declaration) {
    addMissingImports(file, [`import { ${kind} } from '${DEFINE}';`]);
    return;
  }
  if (!namesOf(declaration).includes(kind)) {
    declaration.addNamedImport(kind);
  }
};

/**
 * The app's `resources.ts` with `registration` added: its imports after the last import, its entry last in
 * `defineResources`' object, and its kind imported with `defineResources`.
 */
export const addRegistration = (source: string, { name, kind, imports, value }: Registration) => {
  const file = parse(source);
  // Each edit finds its nodes again: an edit forgets those found before it
  addProperty(findDefine(file), `${name}: ${value}`, true);
  addKind(file, kind);
  addMissingImports(file, imports);
  return file.getFullText();
};
