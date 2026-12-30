import { defineResources, list, single } from '@ampatspell/tiny/resources/define';
import TablerBalloon from '@ampatspell/tiny/icons/tabler--balloon.svelte';
import TablerPhoto from '@ampatspell/tiny/icons/tabler--photo.svelte';
import TablerUser from '@ampatspell/tiny/icons/tabler--user.svelte';
import TablerCalendar from '@ampatspell/tiny/icons/tabler--calendar.svelte';
import { GalleriesList, GalleryEditor } from './resources/galleries/galleries.svelte';
import { getGalleriesList, getGallery } from './resources/galleries/galleries.remote';
import { MessageEditor } from './resources/message/message.svelte';
import { getMessage } from './resources/message/message.remote';
import { UserEditor, UsersList } from './resources/users/users.svelte';
import { getUser, getUserList } from './resources/users/users.remote';
import { DailyItemEditor, DailyList } from './resources/daily/daily.svelte';
import { getDaily, getDailyItem } from './resources/daily/daily.remote';
import { emails } from '@ampatspell/tiny/resources/defined/emails/emails';
import { jobs } from '@ampatspell/tiny/resources/defined/jobs/jobs';

export default defineResources(() => ({
  message: single({
    icon: TablerBalloon,
    edit: {
      load: getMessage,
      model: MessageEditor,
    },
  }),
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
  daily: list({
    icon: TablerCalendar,
    list: {
      load: getDaily,
      model: DailyList,
    },
    edit: {
      load: getDailyItem,
      model: DailyItemEditor,
    },
  }),
  emails: emails(),
  jobs: jobs(),
  users: list({
    icon: TablerUser,
    list: {
      load: getUserList,
      model: UsersList,
    },
    edit: {
      load: getUser,
      model: UserEditor,
    },
  }),
}));
