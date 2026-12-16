import { command, query } from '$app/server';
import * as v from 'valibot';
import { hasKeys } from '@ampatspell/tiny/utils/object';
import { assertRole, getDatabase } from '@ampatspell/tiny/server';

const ID = '__name__';

/** Inserts the __name__ with its defaults, unless it is already. */
const insertDefaults = async () => {
  await getDatabase()
    .insertInto('__name__')
    .values({ id: ID })
    .onConflict((conflict) => conflict.column('id').doNothing())
    .execute();
};

/** The __name__, or `undefined` if it isn't inserted yet. */
const get__Name__Row = async () => {
  return await getDatabase().selectFrom('__name__').select(['id']).where('id', '=', ID).executeTakeFirst();
};

/** The __name__, as its editor edits it. */
export type __Name__ = NonNullable<Awaited<ReturnType<typeof get__Name__Row>>>;

/** The __name__, inserted with its defaults the first time. */
export const get__Name__ = query(async () => {
  await assertRole('admin');
  let __name__ = await get__Name__Row();
  if (!__name__) {
    await insertDefaults();
    __name__ = await get__Name__Row();
  }
  if (!__name__) {
    throw new Error('The __name__ was not inserted');
  }
  return __name__;
});

/** Saves the __name__'s changed fields, and refreshes it. */
export const save__Name__ = command(v.object({}), async (changes) => {
  await assertRole('admin');
  if (hasKeys(changes)) {
    await getDatabase().updateTable('__name__').set(changes).where('id', '=', ID).execute();
    void get__Name__().refresh();
  }
});
