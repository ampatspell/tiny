import TablerMail from '#lib/icons/tabler--mail.svelte';
import { list, type BaseResourceOptions } from '../../define';
import { getEmail, getEmailList } from './emails.remote';
import { EmailEdit } from './emails.svelte';

/**
 * A list resource of the app's emails (`src/tiny/emails.ts`), each shown rendered with its sample props. Add it to
 * the app's `defineResources`, by the name it has in the backend's URLs, with any options of its own:
 *
 *   export default defineResources(() => ({
 *     …
 *     mail: emails({ label: 'Mail' }),
 *   }));
 */
export const emails = (options: Partial<BaseResourceOptions> = {}) => {
  return list({
    icon: TablerMail,
    ...options,
    list: {
      load: getEmailList,
      item: {
        fn: (item) => ({ label: item.id, description: item.subject }),
      },
    },
    edit: {
      load: getEmail,
      editor: EmailEdit,
    },
  });
};
