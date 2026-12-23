// Throws if imported on the client
import '$app/server';
import { findPackageJSON } from 'node:module';
import path from 'node:path';

/** The folder of the package installed as `name`: in this repository, its working copy. */
export const packageFolder = (name: string) => {
  const file = findPackageJSON(name, path.resolve('package.json'));
  if (!file) {
    throw new Error(`${name} isn't installed`);
  }
  return path.dirname(file);
};
