import { defineThumbnails, inside, lazy } from '@ampatspell/tiny/thumbnails';

export default defineThumbnails(() => ({
  types: {
    '400x400': inside(400, 400),
    '1024x1024': lazy(inside(1024, 1024)),
    '2048x2048': lazy(inside(2048, 2048)),
  },
  preview: '400x400',
}));
