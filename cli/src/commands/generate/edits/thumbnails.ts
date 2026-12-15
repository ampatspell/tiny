import { log } from '@clack/prompts';
import { readAppFile } from '../../../files.js';
import { CONFIG_FILE } from '../../../paths.js';

/** Warns of the `thumbnails` a resource uses that the app's `config.ts` doesn't seem to define. */
export const checkThumbnails = (root: string, thumbnails: string[] = []) => {
  if (thumbnails.length === 0) {
    return;
  }
  const source = readAppFile(root, CONFIG_FILE) ?? '';
  const missing = thumbnails.filter((name) => {
    return !new RegExp(`\\b${name}['"]?\\s*:`).test(source);
  });
  if (missing.length > 0) {
    log.warn(`Define the thumbnails it uses in ${CONFIG_FILE}: ${missing.join(', ')}`);
  }
};
