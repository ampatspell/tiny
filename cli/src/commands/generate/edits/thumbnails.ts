import { log } from '@clack/prompts';
import { readAppFile } from '../../../files.js';
import { THUMBNAILS_FILE } from '../../../paths.js';

/** Warns of the `thumbnails` a resource uses that the app's `thumbnails.ts` doesn't seem to define. */
export const checkThumbnails = (root: string, thumbnails: string[] = []) => {
  if (thumbnails.length === 0) {
    return;
  }
  const source = readAppFile(root, THUMBNAILS_FILE) ?? '';
  const missing = thumbnails.filter((name) => {
    return !new RegExp(`\\b${name}['"]?\\s*:`).test(source);
  });
  if (missing.length > 0) {
    log.warn(`Define the thumbnails it uses in ${THUMBNAILS_FILE}: ${missing.join(', ')}`);
  }
};
