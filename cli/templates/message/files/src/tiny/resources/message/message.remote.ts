import { command, query } from '$app/server';
import * as v from 'valibot';
import { hasKeys } from '@ampatspell/tiny/utils/object';
import { assertUser, captureError, getDatabase, getFiles } from '@ampatspell/tiny/server';

const ID = 'message';

/** The roles that may save the message: those `validate.ts` lets on its page. */
const EDITORS: Tiny.Role[] = ['admin', 'editor'];

/** The message the site starts with. */
const LABEL = 'To whom it may concern: It is springtime. It is late afternoon.';

/** The photo the site starts with as its background: the sample photo in tiny's repository on GitHub. */
const BACKGROUND = 'https://raw.githubusercontent.com/ampatspell/tiny/main/assets/film-0677-011.jpg';

/** Stores the sample photo as a file, resolving to its id; `null` if it can't be loaded (reported). */
const saveBackground = async () => {
  try {
    const response = await fetch(BACKGROUND);
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    const stored = await getFiles().saveBlob(await response.blob(), 'film-0677-011.jpg');
    return stored.id;
  } catch (error) {
    captureError({ message: "Couldn't load the message's background", error, context: { url: BACKGROUND } });
    return null;
  }
};

/**
 * Inserts the site's message with its defaults, the springtime message over the sample photo, unless it is already.
 * A photo stored by a request that lost the race to insert it is deleted with the server's unused files.
 */
const insertDefaults = async () => {
  const backgroundId = await saveBackground();
  await getDatabase()
    .insertInto('message')
    .values({ id: ID, label: LABEL, backgroundId })
    .onConflict((conflict) => conflict.column('id').doNothing())
    .execute();
};

/** The site's message with its background file, or `undefined` if it isn't inserted yet. */
const getMessageRow = async () => {
  const row = await getDatabase()
    .selectFrom('message')
    .select(['id', 'label', 'backgroundId'])
    .where('id', '=', ID)
    .executeTakeFirst();
  if (!row) {
    return;
  }
  const [message] = await getFiles().attach([row], 'backgroundId');
  return message;
};

/** The site's message, as its editor edits it: with its background file. */
export type Message = NonNullable<Awaited<ReturnType<typeof getMessageRow>>>;

/** The site's message, inserted with its defaults the first time. */
export const getMessage = query(async () => {
  let message = await getMessageRow();
  if (!message) {
    await insertDefaults();
    message = await getMessageRow();
  }
  if (!message) {
    throw new Error('The message was not inserted');
  }
  return message;
});

/**
 * Saves the message's changed fields (a new background already uploaded, `null` for none), and refreshes it, for admins
 * and editors. A background it no longer has is deleted with the server's unused files.
 */
export const saveMessage = command(
  v.object({
    label: v.optional(v.string()),
    backgroundId: v.optional(v.nullable(v.string())),
  }),
  async (changes) => {
    await assertUser(({ role }) => EDITORS.includes(role) || 'Only admins and editors can save the message');
    if (hasKeys(changes)) {
      await getDatabase().updateTable('message').set(changes).where('id', '=', ID).execute();
      void getMessage().refresh();
    }
  },
);
