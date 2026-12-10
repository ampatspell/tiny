import { log } from '@clack/prompts';
import { readAppFile, readPackage, writeAppFile } from '../../../files.js';
import type { Generator } from './generator.js';

/** The README the `readme` scaffold copies into the app. */
const README = 'README.md';

/** Where the README the `readme` scaffold copies has the app's name. */
const PLACEHOLDER = '{name}';

/** Puts the app's name, from its `package.json`, in place of `{name}` in its README: once copied, it has some. */
export const readme: Generator = (root) => {
  const content = readAppFile(root, README);
  if (content === undefined || !content.includes(PLACEHOLDER)) {
    return;
  }
  const { name } = readPackage(root);
  if (typeof name !== 'string' || name === '') {
    log.warn(`The app's package.json has no name: replace ${PLACEHOLDER} in ${README} by hand`);
    return;
  }
  writeAppFile(root, README, content.replaceAll(PLACEHOLDER, name), { log: false });
  log.step(`Named ${README} ${name}`);
};
