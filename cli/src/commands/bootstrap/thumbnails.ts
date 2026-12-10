import { fileStep } from './step.js';

/** The app's thumbnails, an example: `@tiny/vite` loads its default export. */
export const thumbnails = fileStep({
  file: 'src/tiny/thumbnails.ts',
  mode: 'create',
  content: [
    "import { defineThumbnails } from '@tiny/backend/thumbnails';",
    '',
    '// Made of each image uploaded, keyed by variant name',
    'export default defineThumbnails(',
    '  {',
    '    small: {',
    '      process: (image) => {',
    "        return image.resize(400, 400, { fit: 'inside', withoutEnlargement: true }).webp();",
    '      },',
    '    },',
    '  },',
    "  // The variant a file's `url` is of",
    "  { preview: 'small' },",
    ');',
    '',
  ].join('\n'),
});
