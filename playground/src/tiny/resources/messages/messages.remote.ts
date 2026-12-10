import { command, query } from '$app/server';
import * as v from 'valibot';
import { hasKeys } from '@tiny/backend/utils/object';
import { getDatabase, getFiles } from '@tiny/backend/server';

const ID = 'messages';

/** The site's messages with their background file, or `undefined` if they're not inserted yet. */
const getMessageRow = async () => {
  const row = await getDatabase()
    .selectFrom('messages')
    .select(['id', 'label', 'backgroundId'])
    .where('id', '=', ID)
    .executeTakeFirst();
  if (!row) {
    return;
  }
  const [messages] = await getFiles().attach([row], 'backgroundId');
  return messages;
};

/** The site's messages, as their editor edits them: with their background file. */
export type Messages = NonNullable<Awaited<ReturnType<typeof getMessageRow>>>;

/** The site's messages, inserted with their defaults the first time. */
export const getMessage = query(async (): Promise<Messages> => {
  let messages = await getMessageRow();
  if (!messages) {
    await getDatabase()
      .insertInto('messages')
      .values({ id: ID, label: 'Messages', backgroundId: null })
      .onConflict((conflict) => conflict.column('id').doNothing())
      .execute();
    messages = await getMessageRow();
  }
  if (!messages) {
    throw new Error('Messages were not inserted');
  }
  return messages;
});

/**
 * Saves the messages' changed fields (a new background already uploaded, `null` for none), and refreshes them. A
 * background they no longer have is deleted with the server's unused files.
 */
export const saveMessage = command(
  v.object({
    label: v.optional(v.string()),
    backgroundId: v.optional(v.nullable(v.string())),
  }),
  async (changes) => {
    if (hasKeys(changes)) {
      await getDatabase().updateTable('messages').set(changes).where('id', '=', ID).execute();
      await getMessage().refresh();
    }
  },
);
