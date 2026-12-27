import { defineResources, list } from '@ampatspell/tiny/resources/define';
import TablerUser from '@ampatspell/tiny/icons/tabler--user.svelte';
import { UserEditor, UsersList } from './resources/users/users.svelte';
import { getUser, getUserList } from './resources/users/users.remote';

export default defineResources(() => ({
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
