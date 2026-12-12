// `tiny`: the app's own CLI, if it installs one other than this (as when this one is global), else this one.
import { pathToFileURL } from 'node:url';
import { localEntry } from './local.js';

const entry = localEntry(process.cwd());

if (entry !== undefined) {
  await import(pathToFileURL(entry).href);
} else {
  await import('./main.js');
}
