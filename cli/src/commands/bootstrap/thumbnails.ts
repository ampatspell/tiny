import { THUMBNAILS_FILE } from '../../paths.js';
import { fileStep } from './step.js';

/** The app's thumbnails, an example: `@tiny/vite` loads its default export. */
export const thumbnails = fileStep({
  file: THUMBNAILS_FILE,
  mode: 'create',
  content: [
    "import { defineThumbnails, inside } from '@tiny/backend/thumbnails';",
    '',
    '// Made of each image uploaded, keyed by variant name',
    'export default defineThumbnails(',
    '  {',
    "    '400x400': inside(400, 400),",
    "    '1024x1024': inside(1024, 1024),",
    "    '2048x2048': inside(2048, 2048),",
    '  },',
    "  // The variant a file's `url` is of",
    "  { preview: '400x400' },",
    ');',
    '',
  ].join('\n'),
});
