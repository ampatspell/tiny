import { defineResources, list } from '@ampatspell/tiny/resources/define';
import TablerPhoto from '@ampatspell/tiny/icons/tabler--photo.svelte';
import { GalleriesList, GalleryEditor } from './resources/galleries/galleries.svelte';
import { getGalleriesList, getGallery } from './resources/galleries/galleries.remote';

export default defineResources(() => ({
  galleries: list({
    icon: TablerPhoto,
    list: {
      load: getGalleriesList,
      model: GalleriesList,
    },
    edit: {
      load: getGallery,
      model: GalleryEditor,
    },
  }),
}));
