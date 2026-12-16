import { error } from '@sveltejs/kit';
import { command, query } from '$app/server';
import * as v from 'valibot';
import { hasKeys } from '@ampatspell/tiny/utils/object';
import { assertRole, createId, getDatabase } from '@ampatspell/tiny/server';
import { ErrorCode } from '@ampatspell/tiny/errors';

/** The __name__ items, for the sidebar. */
export const get__Name__ = query(async () => {
  await assertRole('admin');
  return await getDatabase().selectFrom('__name__').select(['id']).orderBy('id').execute();
});

/** A __name__ item by its id; a 404 if there is none. */
const get__Name__ItemRow = async (id: string) => {
  const item = await getDatabase().selectFrom('__name__').selectAll().where('id', '=', id).executeTakeFirst();
  if (!item) {
    error(404, 'Not found', { code: ErrorCode.notFound });
  }
  return item;
};

/** A __name__ item, as its editor edits it. */
export type __Name__Item = Awaited<ReturnType<typeof get__Name__ItemRow>>;

/** A __name__ item by its id, for its editor. */
export const get__Name__Item = query(v.string(), async (id) => {
  await assertRole('admin');
  return await get__Name__ItemRow(id);
});

/** Adds a __name__ item, refreshes the items, and returns its id. */
export const create__Name__Item = command(v.object({}), async (values) => {
  await assertRole('admin');
  const id = createId();
  await getDatabase()
    .insertInto('__name__')
    .values({ ...values, id })
    .execute();
  void get__Name__().refresh();
  return id;
});

/** Saves a __name__ item's changed fields, and refreshes it and the items. */
export const save__Name__Item = command(v.object({ id: v.string() }), async ({ id, ...changes }) => {
  await assertRole('admin');
  if (hasKeys(changes)) {
    await getDatabase().updateTable('__name__').set(changes).where('id', '=', id).execute();
    void get__Name__Item(id).refresh();
    void get__Name__().refresh();
  }
});

/** Deletes a __name__ item, and refreshes the items. */
export const delete__Name__Item = command(v.object({ id: v.string() }), async ({ id }) => {
  await assertRole('admin');
  await getDatabase().deleteFrom('__name__').where('id', '=', id).execute();
  void get__Name__().refresh();
});
