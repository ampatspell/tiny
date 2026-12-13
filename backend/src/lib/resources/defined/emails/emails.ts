import TablerMail from '#lib/icons/tabler--mail.svelte';
import type { BaseResourceOptions, ResourceBuilders } from '../../define';
import { getEmail, getEmailList } from './emails.remote';
import { EmailEdit } from './emails.svelte';

/**
 * A list resource of the app's emails (`src/tiny/emails.ts`), each shown rendered with its sample props. Add it to
 * the app's `defineResources`, with its builders and any options of its own:
 *
 *   export default defineResources(({ list, single }) => [
 *     …
 *     emails({ list }, { label: 'Mail' }),
 *   ]);
 */
export const emails = ({ list }: Pick<ResourceBuilders, 'list'>, options: Partial<BaseResourceOptions> = {}) => {
  return list('emails', {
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
