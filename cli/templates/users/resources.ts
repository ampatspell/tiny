import { defineResources, list } from '@ampatspell/tiny/resources/define';
import TablerUser from '@ampatspell/tiny/icons/tabler--user.svelte';
import { UserEdit } from './resources/users/users.svelte';
import { getUser, getUserList } from './resources/users/users.remote';

export default defineResources(() => ({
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
}));
