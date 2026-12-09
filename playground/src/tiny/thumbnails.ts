import { defineThumbnails } from '@tiny/admin/thumbnails';

export default defineThumbnails(
  {
    small: {
      process: (image) => {
        return image.resize(400, 400, { fit: 'inside', withoutEnlargement: true }).webp();
      },
    },
  },
  { preview: 'small' },
);
