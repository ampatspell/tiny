// The generators `generate` scaffolds name, in `scaffold.json`: `{ "kind": "generate", "generator": "vite" }`.
import { dependencies } from './dependencies.js';
import { docker } from './docker.js';
import type { Generator } from './generator.js';
import { gitignore } from './gitignore.js';
import { imports } from './imports.js';
import { readme } from './readme.js';
import { types } from './types.js';
import { vite } from './vite.js';

/** The generators, by name. */
const GENERATORS: Record<string, Generator> = {
  dependencies,
  vite,
  imports,
  gitignore,
  readme,
  types,
  docker,
};

/** Runs the generator `name` in the app at `root`. */
export const generate = async (root: string, name: string) => {
  if (!Object.hasOwn(GENERATORS, name)) {
    throw new Error(`No generator named ${name}: ${Object.keys(GENERATORS).join(', ')}. Is the CLI up to date?`);
  }
  await GENERATORS[name](root);
};
