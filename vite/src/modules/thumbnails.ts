/**
 * `virtual:tiny/thumbnails`: the app's thumbnails, from its `thumbnails.ts`: those the server makes, and the variant
 * files are previewed as.
 */
import dedent from 'dedent';
import { appDefault, defineVirtualModule } from './define.js';

export const thumbnailsModule = defineVirtualModule('virtual:tiny/thumbnails', () => {
  return dedent`
    const definition = ${appDefault('thumbnails.ts')};
    /** The app's thumbnails: from the default export of \`thumbnails.ts\`, or none. */
    export const thumbnails = definition?.thumbnails ?? {};
    /** The variant a file's \`url\` is of. */
    export const preview = definition?.preview ?? 'original';
  `;
});
