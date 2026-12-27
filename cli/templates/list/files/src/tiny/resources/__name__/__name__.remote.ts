import { error } from '@sveltejs/kit';
import { command, query } from '$app/server';
import * as v from 'valibot';
import { hasKeys } from '@ampatspell/tiny/utils/object';
import { assertNewId, assertRole, getDatabase } from '@ampatspell/tiny/server';
import { ErrorCode } from '@ampatspell/tiny/errors';
import { IdSchema } from '@ampatspell/tiny/utils/schema';

/** The __name__, for the sidebar. */
export const get__Name__ = query(async () => {
  await assertRole('admin');
  return await getDatabase().selectFrom('__name__').select(['id']).orderBy('id').execute();
});

/** __An_item__ in the sidebar. */
export type __Item__Summary = Awaited<ReturnType<typeof get__Name__>>[number];

/** __An_item__ by its id; a 404 if there is none. */
const get__Item__Row = async (id: string) => {
  const item = await getDatabase().selectFrom('__name__').selectAll().where('id', '=', id).executeTakeFirst();
  if (!item) {
    error(404, 'Not found', { code: ErrorCode.notFound });
  }
  return item;
};

/** __An_item__, as its editor edits it. */
export type __Item__ = Awaited<ReturnType<typeof get__Item__Row>>;

/** __An_item__ by its id, for its editor. */
export const get__Item__ = query(v.string(), async (id) => {
  await assertRole('admin');
  return await get__Item__Row(id);
});

/** Adds __an_item__, and refreshes the list. */
export const create__Item__ = command(v.object({ id: IdSchema }), async (values) => {
  await assertRole('admin');
  await assertNewId('__name__', values.id);
  await getDatabase().insertInto('__name__').values(values).execute();
  void get__Name__().refresh();
});

/** Saves __an_item__'s changed fields, and refreshes it and the list. */
export const save__Item__ = command(v.object({ id: v.string() }), async ({ id, ...changes }) => {
  await assertRole('admin');
  if (hasKeys(changes)) {
    await getDatabase().updateTable('__name__').set(changes).where('id', '=', id).execute();
    void get__Item__(id).refresh();
    void get__Name__().refresh();
  }
});

/** Deletes __an_item__, and refreshes the list. */
export const delete__Item__ = command(v.object({ id: v.string() }), async ({ id }) => {
  await assertRole('admin');
  await getDatabase().deleteFrom('__name__').where('id', '=', id).execute();
  void get__Name__().refresh();
});
