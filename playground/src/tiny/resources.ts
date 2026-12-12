import { defineResources } from '@ampatspell/tiny/resources/define';
import TablerBalloon from '@ampatspell/tiny/icons/tabler--balloon.svelte';
import LucideCat from '@ampatspell/tiny/icons/lucide--cat.svelte';
import TablerPhoto from '@ampatspell/tiny/icons/tabler--photo.svelte';
import TablerUser from '@ampatspell/tiny/icons/tabler--user.svelte';
import { GalleryEdit } from './resources/galleries/galleries.svelte';
import { getGalleriesList, getGallery } from './resources/galleries/galleries.remote';
import { SingleEdit } from './resources/single/single.svelte';
import { getSingle } from './resources/single/single.remote';
import { ListItemEdit } from './resources/list/list.svelte';
import { getList, getListItem } from './resources/list/list.remote';
import { MessageEdit } from './resources/message/message.svelte';
import { getMessage } from './resources/message/message.remote';
import { UserEdit } from './resources/users/users.svelte';
import { getUser, getUserList } from './resources/users/users.remote';

export default defineResources(({ list, single }) => [
  single('single', {
    icon: LucideCat,
    edit: {
      load: getSingle,
      editor: SingleEdit,
    },
    isHidden: true,
  }),
  single('message', {
    icon: TablerBalloon,
    edit: {
      load: getMessage,
      editor: MessageEdit,
    },
  }),
  list('list', {
    icon: LucideCat,
    list: {
      load: getList,
    },
    edit: {
      load: getListItem,
      editor: ListItemEdit,
      defaults: {},
    },
    isHidden: true,
  }),
  list('galleries', {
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
  list('users', {
    icon: TablerUser,
    list: {
      load: getUserList,
      item: {
        fn: (item) => ({ label: item.email, description: item.role }),
      },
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
