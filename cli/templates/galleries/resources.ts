import { defineResources, list } from '@ampatspell/tiny/resources/define';
import TablerPhoto from '@ampatspell/tiny/icons/tabler--photo.svelte';
import { GalleryEdit } from './resources/galleries/galleries.svelte';
import { getGalleriesList, getGallery } from './resources/galleries/galleries.remote';

export default defineResources(() => ({
  galleries: list({
    icon: TablerPhoto,
    list: {
      load: getGalleriesList,
      item: {
        fn: (item) => ({ label: item.name, description: item.permalink }),
      },
    },
    edit: {
      load: getGallery,
      editor: GalleryEdit,
      defaults: {
        name: '',
        permalink: '',
        files: [],
      },
    },
  }),
}));
