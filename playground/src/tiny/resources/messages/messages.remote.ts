import { command, query } from '$app/server';
import * as v from 'valibot';
import { hasKeys } from '@tiny/backend/utils/object';
import { getDatabase } from '@tiny/backend/server';

/** The site's messages, as their editor edits them. */
export type Messages = {
  id: string;
  label: string;
  backgroundId: string | null;
};

const ID = 'messages';

/** The site's messages, inserted with their defaults the first time. */
export const getMessage = query(async (): Promise<Messages> => {
  const db = getDatabase();
  const first = () => {
    return db.selectFrom('messages').select(['id', 'label', 'backgroundId']).where('id', '=', ID).executeTakeFirst();
  };
  let messages = await first();
  if (!messages) {
    await db
      .insertInto('messages')
      .values({ id: ID, label: 'Messages', backgroundId: null })
      .onConflict((conflict) => conflict.column('id').doNothing())
      .execute();
    messages = await first();
  }
  if (!messages) {
    throw new Error('Messages were not inserted');
  }
  return messages;
});

/** Saves the messages' changed fields, and refreshes them. */
export const saveMessage = command(
  v.object({
    label: v.optional(v.string()),
  }),
  async (changes) => {
    if (hasKeys(changes)) {
      await getDatabase().updateTable('messages').set(changes).where('id', '=', ID).execute();
      await getMessage().refresh();
    }
  },
);
