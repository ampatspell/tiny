import TablerUser from '#lib/icons/tabler--user.svelte';
import { list, type BaseResourceOptions } from '../../define';
import { getUser, getUserList } from './users.remote';
import { UserEditor, UsersList } from './users.svelte';

/**
 * A list resource of the app's users: each with its email, full name and role, and a new password, to add, change and
 * delete. Add it to the app's `defineResources`, by the name it has in the backend's URLs, with any options of its own:
 *
 *   export default defineResources(() => ({
 *     …
 *     users: users(),
 *   }));
 */
export const users = (options: Partial<BaseResourceOptions> = {}) => {
  return list({
    icon: TablerUser,
    ...options,
    list: {
      load: getUserList,
      model: UsersList,
    },
    edit: {
      load: getUser,
      model: UserEditor,
    },
  });
};
