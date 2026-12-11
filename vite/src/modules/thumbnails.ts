/** `virtual:tiny/thumbnails`: the variant files are previewed as, from the app's `thumbnails.ts`. */
import { EXTENSIONS_DIR } from '../constants.js';

const ID = 'virtual:tiny/thumbnails';
const RESOLVED_ID = '\0' + ID;

export const resolveThumbnailsModule = (id: string) => {
  return id === ID ? RESOLVED_ID : undefined;
};

export const loadThumbnailsModule = (id: string) => {
  if (id !== RESOLVED_ID) {
    return undefined;
  }
  return [
    // Only its `preview`: the thumbnails themselves are made on the server (`virtual:tiny/server`). Optional: a glob,
    // so an app without the file still builds; import.meta.glob inside a virtual module must use root-relative ("/…")
    // patterns.
    `const modules = import.meta.glob(${JSON.stringify(`${EXTENSIONS_DIR}/thumbnails.ts`)}, { eager: true, import: 'default' });`,
    "export const preview = Object.values(modules)[0]?.preview ?? 'original';",
    '',
  ].join('\n');
};
