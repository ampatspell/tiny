// The app's `vite.config`: `tiny()` added to its plugins, the SvelteKit options the backend needs if not set, and
// adapter-node if no adapter is (or adapter-auto, `sv create`'s). Parsed with ts-morph to find where; edited at those
// places only, so the config keeps its formatting.
import { log } from '@clack/prompts';
import { Node, type CallExpression, type ObjectLiteralElementLike, type SourceFile } from 'ts-morph';
import { dependsOn, hasAppFile, keptAppFile, readAppFile, readPackage, writeAppFile } from '../../files.js';
import { addMissingImports, addProperty, findCall, importsOf, indentOf, isCallTo, parse } from '../../source.js';
import type { BootstrapStep } from './step.js';

/** The config files Vite looks for, in its order. */
const CONFIG_FILES = ['vite.config.js', 'vite.config.mjs', 'vite.config.ts', 'vite.config.cjs', 'vite.config.mts'];

const PLUGIN_PACKAGE = '@tiny/vite';
const PLUGIN = 'tiny';
const SVELTEKIT = 'sveltekit';

/** The adapter tiny runs on: a Node server, as it keeps its database and files on disk. */
const ADAPTER_PACKAGE = '@sveltejs/adapter-node';
/** `sv create`'s adapter: as good as none, so it is replaced. */
const AUTO_ADAPTER_PACKAGE = '@sveltejs/adapter-auto';
const ADAPTER = 'adapter';

/** An option of `sveltekit({ … })` the backend needs `true`, by its path. */
interface RequiredOption {
  path: string[];
  /** What it enables, for the log. */
  label: string;
}

const REQUIRED_OPTIONS: RequiredOption[] = [
  { path: ['experimental', 'remoteFunctions'], label: 'remote functions' },
  { path: ['compilerOptions', 'experimental', 'async'], label: '`await` in components' },
];

/** What an edit did (`message`), or couldn't do (`warning`). Nothing if there was nothing to do. */
type Change = { message: string } | { warning: string } | undefined;

/** One edit of the config, which finds what it needs again: an edit forgets the nodes found before it. */
type Edit = (file: SourceFile) => Change;

/** What `configureVite()` did to a config. */
export interface ViteConfigResult {
  source: string;
  /** What was added. */
  messages: string[];
  /** What couldn't be checked or added, to do by hand. */
  warnings: string[];
}

/** The name `tiny` from `@tiny/vite` is imported as, if it is. */
const pluginName = (file: SourceFile) => {
  for (const { node, from } of importsOf(file)) {
    if (from !== PLUGIN_PACKAGE) {
      continue;
    }
    const element = node.getNamedImports().find((each) => {
      return each.getName() === PLUGIN;
    });
    if (element) {
      return element.getAliasNode()?.getText() ?? PLUGIN;
    }
  }
  return undefined;
};

const missingKit = (file: SourceFile): Change => {
  return { warning: `Couldn't find \`${SVELTEKIT}()\` in ${file.getBaseName()}` };
};

/** `tiny()` in the plugins, just before `sveltekit()`, if it isn't called yet. */
const addPlugin: Edit = (file) => {
  const name = pluginName(file) ?? PLUGIN;
  if (findCall(file, name)) {
    return undefined;
  }
  const kit = findCall(file, SVELTEKIT);
  if (!kit) {
    return missingKit(file);
  }
  const plugins = kit.getParent();
  if (!Node.isArrayLiteralExpression(plugins)) {
    return {
      warning: `\`${SVELTEKIT}()\` isn't in a plugins array in ${file.getBaseName()}: add \`${name}()\` to it`,
    };
  }
  const multiline = plugins.getStartLineNumber() !== kit.getStartLineNumber();
  file.insertText(kit.getStart(), multiline ? `${name}(),\n${indentOf(kit)}` : `${name}(), `);
  return { message: `Added \`${name}()\` to ${file.getBaseName()}` };
};

/** `import { tiny } from '@tiny/vite'`, if `tiny()` is called and not imported. */
const addImport: Edit = (file) => {
  if (
    !findCall(file, PLUGIN) ||
    addMissingImports(file, [`import { ${PLUGIN} } from '${PLUGIN_PACKAGE}';`]).length === 0
  ) {
    return undefined;
  }
  return { message: `Imported \`${PLUGIN}\` from ${PLUGIN_PACKAGE} in ${file.getBaseName()}` };
};

/** `import adapter from '@sveltejs/adapter-auto'` made adapter-node's: `sv create`'s adapter is none in particular. */
const replaceAutoAdapter: Edit = (file) => {
  const auto = importsOf(file).find(({ from }) => {
    return from === AUTO_ADAPTER_PACKAGE;
  });
  if (!auto) {
    return undefined;
  }
  auto.node.setModuleSpecifier(ADAPTER_PACKAGE);
  return { message: `Replaced ${AUTO_ADAPTER_PACKAGE} with ${ADAPTER_PACKAGE} in ${file.getBaseName()}` };
};

/** `{ text }` as `kit`'s options, if it has none (`sveltekit()`). */
const addOptions = (kit: CallExpression, text: string) => {
  kit.getSourceFile().insertText(kit.getExpression().getEnd() + 1, `{ ${text} }`);
};

/** The name adapter-node's default export is imported as, if it is. */
const adapterName = (file: SourceFile) => {
  const adapter = importsOf(file).find(({ from }) => {
    return from === ADAPTER_PACKAGE;
  });
  return adapter?.node.getDefaultImport()?.getText();
};

/** `adapter: adapter()` in `sveltekit({ … })`, if it has no adapter. */
const addAdapter: Edit = (file) => {
  const kit = findCall(file, SVELTEKIT);
  if (!kit) {
    return missingKit(file);
  }
  const text = `${ADAPTER}: ${adapterName(file) ?? ADAPTER}()`;
  const [options] = kit.getArguments();
  if (!options) {
    addOptions(kit, text);
  } else if (!Node.isObjectLiteralExpression(options)) {
    return { warning: `Couldn't check \`${ADAPTER}\` in ${file.getBaseName()}: set it to ${ADAPTER_PACKAGE}'s` };
  } else if (options.getProperty(ADAPTER)) {
    return undefined;
  } else {
    addProperty(options, text);
  }
  return { message: `Added ${ADAPTER_PACKAGE} to ${file.getBaseName()}` };
};

/** `import adapter from '@sveltejs/adapter-node'`, if `sveltekit({ adapter: adapter() })` calls it and nothing imports it. */
const addAdapterImport: Edit = (file) => {
  const [options] = findCall(file, SVELTEKIT)?.getArguments() ?? [];
  if (!Node.isObjectLiteralExpression(options)) {
    return undefined;
  }
  const property = options.getProperty(ADAPTER);
  if (!Node.isPropertyAssignment(property) || !isCallTo(property.getInitializer(), ADAPTER)) {
    return undefined;
  }
  if (addMissingImports(file, [`import ${ADAPTER} from '${ADAPTER_PACKAGE}';`]).length === 0) {
    return undefined;
  }
  return { message: `Imported \`${ADAPTER}\` from ${ADAPTER_PACKAGE} in ${file.getBaseName()}` };
};

/** `a: { b: true }`, for the path `['a', 'b']`. */
const nested = ([key, ...rest]: string[]): string => {
  return rest.length === 0 ? `${key}: true` : `${key}: { ${nested(rest)} }`;
};

/** Sets `option` to `true` in `sveltekit({ … })`, if it isn't set. One set otherwise is the app's: warned of. */
const requireOption = ({ path: keys, label }: RequiredOption): Edit => {
  const option = keys.join('.');
  return (file) => {
    const kit = findCall(file, SVELTEKIT);
    if (!kit) {
      return missingKit(file);
    }
    const enabled = { message: `Enabled ${label} in ${file.getBaseName()} (\`${option}\`)` };
    const unchecked = { warning: `Couldn't check \`${option}\` in ${file.getBaseName()}: set it to \`true\`` };
    let value: Node | undefined = kit.getArguments()[0];
    if (!value) {
      addOptions(kit, nested(keys));
      return enabled;
    }
    for (const [index, key] of keys.entries()) {
      if (!Node.isObjectLiteralExpression(value)) {
        return unchecked;
      }
      const property: ObjectLiteralElementLike | undefined = value.getProperty(key);
      if (!property) {
        addProperty(value, nested(keys.slice(index)));
        return enabled;
      }
      if (!Node.isPropertyAssignment(property)) {
        return unchecked;
      }
      value = property.getInitializer();
    }
    if (Node.isTrueLiteral(value)) {
      return undefined;
    }
    return { warning: `\`${option}\` is \`${value?.getText()}\` in ${file.getBaseName()}: tiny needs it \`true\`` };
  };
};

const EDITS: Edit[] = [
  addPlugin,
  addImport,
  replaceAutoAdapter,
  addAdapter,
  addAdapterImport,
  ...REQUIRED_OPTIONS.map(requireOption),
];

/** `source`, the config `fileName`, with `tiny()` and the options the backend needs. */
export const configureVite = (fileName: string, source: string): ViteConfigResult => {
  const file = parse(fileName, source);
  const messages: string[] = [];
  const warnings: string[] = [];
  for (const edit of EDITS) {
    const change = edit(file);
    if (change === undefined) {
      continue;
    }
    if ('message' in change) {
      messages.push(change.message);
    } else if (!warnings.includes(change.warning)) {
      warnings.push(change.warning);
    }
  }
  return { source: file.getFullText(), messages, warnings };
};

/**
 * Adds `tiny()` to the app's Vite config, enables remote functions and `await` in components if they aren't, and
 * sets adapter-node if no adapter is, or adapter-auto. Runs before the app is loaded: without them, loading it fails.
 */
export const vite: BootstrapStep = {
  run: (root) => {
    const name = CONFIG_FILES.find((each) => {
      return hasAppFile(root, each);
    });
    if (!name) {
      log.warn(`No vite.config found: add \`${PLUGIN}()\` from ${PLUGIN_PACKAGE} to the app's Vite config`);
      return;
    }
    const { source, messages, warnings } = configureVite(name, readAppFile(root, name) ?? '');
    for (const warning of warnings) {
      log.warn(warning);
    }
    if (messages.length === 0) {
      if (warnings.length === 0) {
        keptAppFile(name);
      }
      return;
    }
    writeAppFile(root, name, source, { log: false });
    for (const message of messages) {
      log.step(message);
    }
    if (source.includes(ADAPTER_PACKAGE) && !dependsOn(readPackage(root), ADAPTER_PACKAGE)) {
      log.warn(`${name} uses ${ADAPTER_PACKAGE}, which the app doesn't depend on: npm install -D ${ADAPTER_PACKAGE}`);
    }
  },
};
