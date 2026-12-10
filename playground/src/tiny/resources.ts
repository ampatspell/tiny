import { defineResources } from '@tiny/admin/resources/define';
import TablerBalloon from '@tiny/admin/icons/tabler--balloon.svelte';
import TablerPhoto from '@tiny/admin/icons/tabler--photo.svelte';
import { GalleryEdit } from './resources/galleries/editor.svelte';
import { getGalleries, getGallery } from './resources/galleries/galleries.remote';
import GalleryItem from './resources/galleries/item.svelte';
import { MessagesEdit } from './resources/messages/editor.svelte';
import { getMessage } from './resources/messages/messages.remote';

export default defineResources(({ list, single }) => [
  single('messages', {
    icon: TablerBalloon,
    edit: {
      load: getMessage,
      editor: MessagesEdit,
    },
  }),
  list('galleries', {
    icon: TablerPhoto,
    list: {
      load: getGalleries,
      component: GalleryItem,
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
]);
