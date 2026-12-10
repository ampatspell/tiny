import { defineResources } from '@ampatspell/tiny-backend/resources/define';
import TablerBalloon from '@ampatspell/tiny-backend/icons/tabler--balloon.svelte';
import TablerPhoto from '@ampatspell/tiny-backend/icons/tabler--photo.svelte';
import TablerUser from '@ampatspell/tiny-backend/icons/tabler--user.svelte';
import { GalleryEdit } from './resources/galleries/editor.svelte';
import { getGalleriesList, getGallery } from './resources/galleries/galleries.remote';
import GalleryItem from './resources/galleries/item.svelte';
import { MessagesEdit } from './resources/messages/editor.svelte';
import { getMessage } from './resources/messages/messages.remote';
import { UserEdit } from './resources/users/editor.svelte';
import { getUser, getUserList } from './resources/users/users.remote';
import UserItem from './resources/users/item.svelte';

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
      load: getGalleriesList,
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
  list('users', {
    icon: TablerUser,
    list: {
      load: getUserList,
      component: UserItem,
    },
    edit: {
      load: getUser,
      editor: UserEdit,
      defaults: {
        email: '',
        role: 'visitor',
      },
    },
  }),
]);
