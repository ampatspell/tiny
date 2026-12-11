import { command, query } from '$app/server';
import * as v from 'valibot';
import { hasKeys } from '@ampatspell/tiny/utils/object';
import { assertRole, getDatabase } from '@ampatspell/tiny/server';

const ID = 'single';

/** Inserts the single with its defaults, unless it is already. */
const insertDefaults = async () => {
  await getDatabase()
    .insertInto('single')
    .values({ id: ID })
    .onConflict((conflict) => conflict.column('id').doNothing())
    .execute();
};

/** The single, or `undefined` if it isn't inserted yet. */
const getSingleRow = async () => {
  return await getDatabase().selectFrom('single').select(['id']).where('id', '=', ID).executeTakeFirst();
};

/** The single, as its editor edits it. */
export type Single = NonNullable<Awaited<ReturnType<typeof getSingleRow>>>;

/** The single, inserted with its defaults the first time. */
export const getSingle = query(async () => {
  await assertRole('admin');
  let single = await getSingleRow();
  if (!single) {
    await insertDefaults();
    single = await getSingleRow();
  }
  if (!single) {
    throw new Error('The single was not inserted');
  }
  return single;
});

/** Saves the single's changed fields, and refreshes it. */
export const saveSingle = command(v.object({}), async (changes) => {
  await assertRole('admin');
  if (hasKeys(changes)) {
    await getDatabase().updateTable('single').set(changes).where('id', '=', ID).execute();
    getSingle().refresh();
  }
});
