// The app's `vite.config`: `tiny()` added to its plugins, the SvelteKit options the backend needs if not set,
// `vitePreprocess()` if nothing preprocesses, and adapter-node if no adapter is (or adapter-auto, `sv create`'s); and,
// for an app that reports its errors to Sentry, `sentrySourceMaps()`.
// Parsed with sv-utils to find where; edited as text at those places only, so the config keeps its formatting.
import { log } from '@clack/prompts';
import type { AstTypes } from '@sveltejs/sv-utils';
import { dependsOn, hasAppFile, readAppFile, readPackage } from '../../../files.js';
import { VITE_CONFIG_FILES } from '../../../paths.js';
import { run } from '../../../utils.js';
import type { Workspace } from '../workspace.js';
import { findCall, findNode, importsOf, keyOf } from './ast.js';
import {
  addAfterImports,
  addImports,
  appendItem,
  applyEdits,
  fragment,
  indentAt,
  lineAt,
  parseSource,
  span,
  textOf,
  type Source,
} from './source.js';

type ObjectExpression = AstTypes.ObjectExpression;

const PLUGIN_PACKAGE = '@ampatspell/tiny/vite';
const PLUGIN = 'tiny';
const SVELTEKIT = 'sveltekit';

const SENTRY_PACKAGE = '@ampatspell/tiny-sentry/vite';
const SENTRY = 'sentrySourceMaps';
/** The environment variables `sentrySourceMaps()` is given, read above the config. */
const SENTRY_VARIABLES = [
  "// Where a production build uploads its source maps, from `.env` or the environment: without all three, it doesn't",
  "const { SENTRY_URL, SENTRY_AUTH_TOKEN, SENTRY_PROJECT } = loadEnv('production', '.', 'SENTRY_');",
].join('\n');

/** The adapter tiny runs on: a Node server, as it keeps its database and files on disk. */
const ADAPTER_PACKAGE = '@sveltejs/adapter-node';
/** `sv create`'s adapter: as good as none, so it is replaced. */
const AUTO_ADAPTER_PACKAGE = '@sveltejs/adapter-auto';
const ADAPTER = 'adapter';

/** What compiles components' `<style lang="scss">` before Svelte does, which an email's injected styles need. */
const PREPROCESS_PACKAGE = '@sveltejs/vite-plugin-svelte';
const PREPROCESS = 'vitePreprocess';
const PREPROCESS_OPTION = 'preprocess';

/** An option of `sveltekit({ … })` the backend needs `true`, by its path. */
type RequiredOption = {
  path: string[];
  /** What it enables, for the log. */
  label: string;
};

const REQUIRED_OPTIONS: RequiredOption[] = [
  { path: ['experimental', 'remoteFunctions'], label: 'remote functions' },
  { path: ['compilerOptions', 'experimental', 'async'], label: '`await` in components' },
];

/** What an edit did: the config's text after it, and what it did (`message`); or what it couldn't do (`warning`). */
type Change = { text: string; message: string } | { warning: string } | undefined;

/** One edit of the config, `file`: of its text as the edits before it left it, parsed again. */
type Edit = (source: Source, file: string) => Change;

/** The name the default (no `imported`) or named import `imported` of `from` is imported as, if it is. */
const importedAs = (source: Source, from: string, imported?: string) => {
  for (const declaration of importsOf(source.ast)) {
    if (declaration.source.value !== from) {
      continue;
    }
    for (const specifier of declaration.specifiers) {
      if (imported === undefined && specifier.type === 'ImportDefaultSpecifier') {
        return specifier.local.name;
      }
      if (
        imported !== undefined &&
        specifier.type === 'ImportSpecifier' &&
        specifier.imported.type === 'Identifier' &&
        specifier.imported.name === imported
      ) {
        return specifier.local.name;
      }
    }
  }
  return undefined;
};

/** The property `key` of `object`, if it has one. */
const propertyOf = (object: ObjectExpression, key: string) => {
  return object.properties.find((property): property is AstTypes.Property => {
    return keyOf(property) === key;
  });
};

const missingKit = (file: string) => {
  return { warning: `Couldn't find \`${SVELTEKIT}()\` in ${file}` };
};

/** A plugin of tiny's packages, as `addPlugin` adds it. */
type Plugin = {
  /** The function that makes it. */
  name: string;
  /** The package it's imported from. */
  from: string;
  /** Where it's added: just before `sveltekit()`, or last in the plugins. */
  place: 'before-kit' | 'last';
  /** What it's called with, as written; nothing if left out. */
  options?: string;
  /** What `options` uses: a statement added above the config, and the imports it needs. */
  setup?: { imports: string[]; statement: string };
};

/** The plugin called in the plugins, on its own line if `sveltekit()` is, and imported, if it isn't called yet. */
const addPlugin = ({ name: imported, from, place, options = '', setup }: Plugin): Edit => {
  return (source, file) => {
    const name = importedAs(source, from, imported) ?? imported;
    if (findCall(source.ast, name)) {
      return undefined;
    }
    const kit = findCall(source.ast, SVELTEKIT);
    if (!kit) {
      return missingKit(file);
    }
    const plugins = findNode(source.ast, (node): node is AstTypes.ArrayExpression => {
      return node.type === 'ArrayExpression' && node.elements.includes(kit);
    });
    if (!plugins) {
      return { warning: `\`${SVELTEKIT}()\` isn't in a plugins array in ${file}: add \`${name}()\` to it` };
    }
    const { start } = span(source, kit);
    const isMultiline = lineAt(source.text, span(source, plugins).start) !== lineAt(source.text, start);
    const separator = isMultiline ? `,\n${indentAt(source.text, start)}` : ', ';
    const call = `${name}(${options})`;
    const edit = run(() => {
      if (place === 'before-kit') {
        return { start, end: start, text: `${call}${separator}` };
      }
      const { end } = span(source, plugins.elements.at(-1) ?? kit);
      return { start: end, end, text: `${separator}${call}` };
    });
    const imports = [`import { ${imported} } from '${from}';`, ...(setup?.imports ?? [])];
    const text = addImports(parseSource(applyEdits(source.text, [edit])), imports);
    return {
      text: setup ? addAfterImports(parseSource(text), setup.statement) : text,
      message: `Added \`${name}()\` from ${from} to ${file}`,
    };
  };
};

const addTiny = addPlugin({ name: PLUGIN, from: PLUGIN_PACKAGE, place: 'before-kit' });

const addSentry = addPlugin({
  name: SENTRY,
  from: SENTRY_PACKAGE,
  place: 'last',
  options: '{ url: SENTRY_URL, authToken: SENTRY_AUTH_TOKEN, project: SENTRY_PROJECT }',
  setup: { imports: ["import { loadEnv } from 'vite';"], statement: SENTRY_VARIABLES },
});

/** `import adapter from '@sveltejs/adapter-auto'` made adapter-node's: `sv create`'s adapter is none in particular. */
const replaceAutoAdapter: Edit = (source, file) => {
  const auto = importsOf(source.ast).find((declaration) => {
    return declaration.source.value === AUTO_ADAPTER_PACKAGE;
  });
  if (!auto) {
    return undefined;
  }
  const quote = textOf(source, auto.source)[0];
  const edit = { ...span(source, auto.source), text: `${quote}${ADAPTER_PACKAGE}${quote}` };
  return {
    text: applyEdits(source.text, [edit]),
    message: `Replaced ${AUTO_ADAPTER_PACKAGE} with ${ADAPTER_PACKAGE} in ${file}`,
  };
};

/**
 * `source`'s text with the property `make` returns (`key: value`, given `sveltekit(…)`'s options) added to them: the
 * object given it if it has none. Nothing if `make` returns nothing; a warning that says to set `option` without the
 * call, or with options that aren't an object.
 */
const addToKit = (
  source: Source,
  file: string,
  option: string,
  make: (options: ObjectExpression | undefined) => string | undefined,
) => {
  const kit = findCall(source.ast, SVELTEKIT);
  if (!kit) {
    return missingKit(file);
  }
  const [options] = kit.arguments;
  if (options && options.type !== 'ObjectExpression') {
    return { warning: `Couldn't check \`${option}\` in ${file}: set it in \`${SVELTEKIT}({ … })\`` };
  }
  const property = make(options);
  if (property === undefined) {
    return undefined;
  }
  if (!options) {
    const at = source.text.indexOf('(', span(source, kit.callee).end) + 1;
    return { text: applyEdits(source.text, [{ start: at, end: at, text: `{ ${property} }` }]) };
  }
  return { text: applyEdits(source.text, [appendItem(source, options, options.properties, fragment(property))]) };
};

/** `option: name()` in `sveltekit({ … })`, and `name` imported with `statement`, if it has no `option`. */
const addCallOption = (option: string, name: string, statement: string, message: string): Edit => {
  return (source, file) => {
    const change = addToKit(source, file, option, (options) => {
      return options && propertyOf(options, option) ? undefined : `${option}: ${name}()`;
    });
    if (!change || 'warning' in change) {
      return change;
    }
    return { text: addImports(parseSource(change.text), [statement]), message: `${message} to ${file}` };
  };
};

/** `adapter: adapter()` in `sveltekit({ … })`, with adapter-node, if it has no adapter. */
const addAdapter: Edit = (source, file) => {
  const name = importedAs(source, ADAPTER_PACKAGE) ?? ADAPTER;
  const statement = `import ${name} from '${ADAPTER_PACKAGE}';`;
  return addCallOption(ADAPTER, name, statement, `Added ${ADAPTER_PACKAGE}`)(source, file);
};

/** `preprocess: vitePreprocess()` in `sveltekit({ … })`, if nothing preprocesses. */
const addPreprocess: Edit = (source, file) => {
  const name = importedAs(source, PREPROCESS_PACKAGE, PREPROCESS) ?? PREPROCESS;
  const statement = `import { ${PREPROCESS} } from '${PREPROCESS_PACKAGE}';`;
  return addCallOption(PREPROCESS_OPTION, name, statement, `Added \`${PREPROCESS}()\``)(source, file);
};

/** `a: { b: true }`, for the path `['a', 'b']`. */
const nested = ([key, ...rest]: string[]): string => {
  return rest.length === 0 ? `${key}: true` : `${key}: { ${nested(rest)} }`;
};

/** Sets `option` to `true` in `sveltekit({ … })`, if it isn't set. One set otherwise is the app's: warned of. */
const requireOption = ({ path: keys, label }: RequiredOption): Edit => {
  const option = keys.join('.');
  return (source, file) => {
    const enabled = `Enabled ${label} in ${file} (\`${option}\`)`;
    const unchecked = { warning: `Couldn't check \`${option}\` in ${file}: set it to \`true\`` };
    const kit = findCall(source.ast, SVELTEKIT);
    if (!kit) {
      return missingKit(file);
    }
    const [options] = kit.arguments;
    if (!options) {
      const change = addToKit(source, file, option, () => nested(keys));
      return change && 'text' in change ? { text: change.text, message: enabled } : change;
    }
    let value: AstTypes.Node = options;
    for (const [index, key] of keys.entries()) {
      if (value.type !== 'ObjectExpression') {
        return unchecked;
      }
      const property = propertyOf(value, key);
      if (!property) {
        const edit = appendItem(source, value, value.properties, fragment(nested(keys.slice(index))));
        return { text: applyEdits(source.text, [edit]), message: enabled };
      }
      value = property.value;
    }
    if (value.type === 'Literal' && value.value === true) {
      return undefined;
    }
    return { warning: `\`${option}\` is \`${textOf(source, value)}\` in ${file}: tiny needs it \`true\`` };
  };
};

/** What tiny needs of the config. */
const TINY_EDITS: Edit[] = [
  addTiny,
  replaceAutoAdapter,
  addAdapter,
  addPreprocess,
  ...REQUIRED_OPTIONS.map(requireOption),
];

/** The config `file`'s `text` with `edits` made, one after another, and what they did. */
const edit = (file: string, text: string, edits: Edit[]) => {
  const messages: string[] = [];
  const warnings: string[] = [];
  let current = text;
  for (const each of edits) {
    const change = each(parseSource(current), file);
    if (change === undefined) {
      continue;
    }
    if ('warning' in change) {
      if (!warnings.includes(change.warning)) {
        warnings.push(change.warning);
      }
      continue;
    }
    current = change.text;
    messages.push(change.message);
  }
  return { text: current, messages, warnings };
};

/** Makes `edits` to the app's Vite config, logging each. Without a config, warns to add `plugin` to it. */
const editConfig = (workspace: Workspace, edits: Edit[], plugin: string) => {
  const file = VITE_CONFIG_FILES.find((each) => {
    return hasAppFile(workspace.root, each);
  });
  if (!file) {
    log.warn(`No vite.config found: add ${plugin} to the app's Vite config`);
    return;
  }
  const { text, messages, warnings } = edit(file, readAppFile(workspace.root, file) ?? '', edits);
  const written = workspace.file(file, () => {
    return messages.length > 0 ? text : false;
  });
  for (const message of written ? messages : []) {
    log.message(message);
  }
  for (const warning of warnings) {
    log.warn(warning);
  }
  const pkg = readPackage(workspace.root);
  for (const dependency of [ADAPTER_PACKAGE, PREPROCESS_PACKAGE]) {
    if (written && text.includes(dependency) && !dependsOn(pkg, dependency)) {
      log.warn(`${file} uses ${dependency}, which the app doesn't depend on: npm install -D ${dependency}`);
    }
  }
};

/**
 * Adds `tiny()` to the app's Vite config, enables remote functions and `await` in components if they aren't, adds
 * `vitePreprocess()` if nothing preprocesses, and sets adapter-node if no adapter is, or adapter-auto. Runs before the
 * app is loaded: without them, loading it fails.
 */
export const configureVite = (workspace: Workspace) => {
  editConfig(workspace, TINY_EDITS, `\`${PLUGIN}()\` from ${PLUGIN_PACKAGE}`);
};

/** Adds `sentrySourceMaps()` to the app's Vite config, which uploads a production build's source maps. */
export const addSourceMaps = (workspace: Workspace) => {
  editConfig(workspace, [addSentry], `\`${SENTRY}()\` from ${SENTRY_PACKAGE}`);
};
