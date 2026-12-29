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

/** Where a file of a package in the repository, such as `backend/docs/fields.md`, is installed. */
export const installedPath = (source: string) => {
  const [folder, ...rest] = source.split('/');
  const name = folder === 'backend' ? '@ampatspell/tiny' : `@ampatspell/tiny-${folder}`;
  return path.join(packageFolder(name), ...rest);
};
