import { defineThumbnails, inside } from '@ampatspell/tiny-backend/thumbnails';

export default defineThumbnails(
  {
    '400x400': inside(400, 400),
    '1024x1024': inside(1024, 1024),
    '2048x2048': inside(2048, 2048),
  },
  { preview: '400x400' },
);
