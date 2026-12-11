import { error } from '@sveltejs/kit';
import { command, query } from '$app/server';
import * as v from 'valibot';
import { hasKeys } from '@ampatspell/tiny/utils/object';
import { assertRole, createId, getDatabase } from '@ampatspell/tiny/server';
import { ErrorCode } from '@ampatspell/tiny/errors';

/** The list items, for the sidebar. */
export const getList = query(async () => {
  await assertRole('admin');
  return await getDatabase().selectFrom('list').select(['id']).orderBy('id').execute();
});

/** A list item by its id; a 404 if there is none. */
const getListItemRow = async (id: string) => {
  const item = await getDatabase().selectFrom('list').selectAll().where('id', '=', id).executeTakeFirst();
  if (!item) {
    error(404, 'Not found', { code: ErrorCode.notFound });
  }
  return item;
};

/** A list item, as its editor edits it. */
export type ListItem = Awaited<ReturnType<typeof getListItemRow>>;

/** A list item by its id, for its editor. */
export const getListItem = query(v.string(), async (id) => {
  await assertRole('admin');
  return await getListItemRow(id);
});

/** Adds a list item, refreshes the items, and returns its id. */
export const createListItem = command(v.object({}), async (values) => {
  await assertRole('admin');
  const id = createId();
  await getDatabase()
    .insertInto('list')
    .values({ ...values, id })
    .execute();
  getList().refresh();
  return id;
});

/** Saves a list item's changed fields, and refreshes it and the items. */
export const saveListItem = command(v.object({ id: v.string() }), async ({ id, ...changes }) => {
  await assertRole('admin');
  if (hasKeys(changes)) {
    await getDatabase().updateTable('list').set(changes).where('id', '=', id).execute();
    getListItem(id).refresh();
    getList().refresh();
  }
});

/** Deletes a list item, and refreshes the items. */
export const deleteListItem = command(v.object({ id: v.string() }), async ({ id }) => {
  await assertRole('admin');
  await getDatabase().deleteFrom('list').where('id', '=', id).execute();
  getList().refresh();
});
