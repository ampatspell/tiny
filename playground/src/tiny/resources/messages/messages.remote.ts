import { command, query } from '$app/server';
import * as v from 'valibot';
import { hasKeys } from '@ampatspell/tiny-backend/utils/object';
import { getDatabase, getFiles } from '@ampatspell/tiny-backend/server';

const ID = 'messages';

/** The message the site starts with. */
const LABEL = 'To whom it may concern: It is springtime. It is late afternoon.';

/** The photo the site starts with as its background: the sample photo in tiny's repository on GitHub. */
const BACKGROUND = 'https://raw.githubusercontent.com/ampatspell/tiny/main/assets/film-0677-011.jpg';

/** Stores the sample photo as a file, resolving to its id; `null` if it can't be loaded (logged). */
const saveBackground = async () => {
  try {
    const response = await fetch(BACKGROUND);
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    const stored = await getFiles().saveBlob(await response.blob(), 'film-0677-011.jpg');
    return stored.id;
  } catch (error) {
    console.error(`Couldn't load the messages' background from ${BACKGROUND}`, error);
    return null;
  }
};

/**
 * Inserts the site's messages with their defaults, the springtime message over the sample photo, unless they are
 * already. A photo stored by a request that lost the race to insert them is deleted with the server's unused files.
 */
const insertDefaults = async () => {
  const backgroundId = await saveBackground();
  await getDatabase()
    .insertInto('messages')
    .values({ id: ID, label: LABEL, backgroundId })
    .onConflict((conflict) => conflict.column('id').doNothing())
    .execute();
};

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
    await insertDefaults();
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
      getMessage().refresh();
    }
  },
);
