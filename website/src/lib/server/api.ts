// Throws if imported on the client
import '$app/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { modules, type Module } from '#lib/api/modules.js';
import { readDeclarations, type Declaration } from './declarations.js';
import { parseMarkdown } from './markdown.js';
import { packageFolder } from './packages.js';
import { addIds, elementsOf } from './tree.js';

const fence = (code: string) => {
  return ['```ts', code, '```'].join('\n');
};

/** The `.d.ts` of the module imported as `specifier`, by its package's `exports`. */
const typesOf = async (specifier: string) => {
  const [scope, name, ...rest] = specifier.split('/');
  const folder = packageFolder(`${scope}/${name}`);
  const { exports } = JSON.parse(await readFile(path.join(folder, 'package.json'), 'utf8'));
  const types = exports[['.', ...rest].join('/')]?.types;
  if (!types) {
    throw new Error(`There is no ${specifier}, which src/lib/api/modules.ts lists`);
  }
  return path.join(folder, types);
};

/** A module's page, in markdown: how it's imported, then each of its exports under a heading of its own. */
const pageOf = ({ title, description, specifier }: Module, declarations: Declaration[]) => {
  const component = declarations.find(({ kind }) => kind === 'component');
  return [
    `# ${title}`,
    `${description}.`,
    fence(`import ${component?.name ?? '{ … }'} from '${specifier}';`),
    ...declarations.flatMap(({ name, doc, code }) => [`## \`${name}\``, fence(code), doc]),
  ].join('\n\n');
};

/** Reads a module of the package installed, for its page: its tree, and its headings. */
export const loadModule = async (name: string) => {
  const module = modules.find((module) => module.name === name);
  if (!module) {
    throw new Error(`No module is named '${name}'`);
  }
  const tree = await parseMarkdown(pageOf(module, await readDeclarations(await typesOf(module.specifier))));
  return { tree, headings: addIds(elementsOf(tree)) };
};
