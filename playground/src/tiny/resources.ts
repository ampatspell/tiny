import { defineResources, list, single } from '@ampatspell/tiny/resources/define';
import TablerBalloon from '@ampatspell/tiny/icons/tabler--balloon.svelte';
import TablerMail from '@ampatspell/tiny/icons/tabler--mail.svelte';
import TablerPhoto from '@ampatspell/tiny/icons/tabler--photo.svelte';
import TablerUser from '@ampatspell/tiny/icons/tabler--user.svelte';
import TablerSun from '@ampatspell/tiny/icons/tabler--sun.svelte';
import { GalleriesList, GalleryEdit } from './resources/galleries/galleries.svelte';
import { getGalleriesList, getGallery } from './resources/galleries/galleries.remote';
import { MessageEdit } from './resources/message/message.svelte';
import { getMessage } from './resources/message/message.remote';
import { UserEdit, UsersList } from './resources/users/users.svelte';
import { getUser, getUserList } from './resources/users/users.remote';
import { DailyItemEdit, DailyList } from './resources/daily/daily.svelte';
import { getDaily, getDailyItem } from './resources/daily/daily.remote';
import { EmailTakenEdit } from './resources/email-taken/email-taken.svelte';
import { getEmailTaken } from './resources/email-taken/email-taken.remote';
import { RowErrorsEdit } from './resources/row-errors/row-errors.svelte';
import { getRowErrors } from './resources/row-errors/row-errors.remote';
import { emails } from '@ampatspell/tiny/resources/defined/emails/emails';

export default defineResources(() => ({
  message: single({
    icon: TablerBalloon,
    edit: {
      load: getMessage,
      model: MessageEdit,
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
      model: GalleryEdit,
    },
  }),
  users: list({
    icon: TablerUser,
    list: {
      load: getUserList,
      model: UsersList,
    },
    edit: {
      load: getUser,
      model: UserEdit,
    },
  }),
  daily: list({
    icon: TablerSun,
    list: {
      load: getDaily,
      model: DailyList,
    },
    edit: {
      load: getDailyItem,
      model: DailyItemEdit,
    },
  }),
  emails: emails({ isHidden: true }),
  // Its save always fails, to see what the admin shows then
  'email-taken': single({
    icon: TablerMail,
    isHidden: true,
    edit: {
      load: getEmailTaken,
      model: EmailTakenEdit,
    },
  }),
  // The same, of an array's rows
  'row-errors': single({
    icon: TablerMail,
    isHidden: true,
    edit: {
      load: getRowErrors,
      model: RowErrorsEdit,
    },
  }),
}));
