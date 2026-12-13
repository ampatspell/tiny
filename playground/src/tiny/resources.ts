import { defineResources, list, single } from '@ampatspell/tiny/resources/define';
import { asAction } from '@ampatspell/tiny/utils/action.svelte';
import { resolve } from '$app/paths';
import TablerBalloon from '@ampatspell/tiny/icons/tabler--balloon.svelte';
import LucideCat from '@ampatspell/tiny/icons/lucide--cat.svelte';
import TablerPhoto from '@ampatspell/tiny/icons/tabler--photo.svelte';
import TablerUser from '@ampatspell/tiny/icons/tabler--user.svelte';
import TablerSun from '@ampatspell/tiny/icons/tabler--sun.svelte';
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
import { DailyItemEdit } from './resources/daily/daily.svelte';
import { getDaily, getDailyItem } from './resources/daily/daily.remote';
import DailyListItem from './resources/daily/item.svelte';
import { emails } from '@ampatspell/tiny/resources/defined/emails/emails';

export default defineResources(() => ({
  single: single({
    icon: LucideCat,
    edit: {
      load: getSingle,
      editor: SingleEdit,
    },
    isHidden: true,
  }),
  list: list({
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
  message: single({
    icon: TablerBalloon,
    edit: {
      load: getMessage,
      editor: MessageEdit,
    },
  }),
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
  users: list({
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
  daily: list({
    icon: TablerSun,
    frontend: asAction(resolve('/daily')),
    list: {
      load: getDaily,
      item: {
        component: DailyListItem,
      },
    },
    edit: {
      load: getDailyItem,
      editor: DailyItemEdit,
      defaults: {
        number: 0,
        date: '',
        caption: '',
        fileId: null,
        file: undefined,
      },
    },
  }),
  emails: emails({ isHidden: true }),
}));
