import { error } from '@sveltejs/kit';
import { command, query } from '$app/server';
import * as v from 'valibot';
import { hasKeys } from '@ampatspell/tiny/utils/object';
import { assertRole, getDatabase, getFiles } from '@ampatspell/tiny/server';
import { ErrorCode } from '@ampatspell/tiny/errors';
import { IdSchema } from '@ampatspell/tiny/utils/schema';

/** The __name__, newest first, for the sidebar. */
export const get__Name__ = query(async () => {
  await assertRole('admin');
  return await getDatabase()
    .selectFrom('__name__')
    .select(['id', 'number', 'date', 'caption'])
    .orderBy('date', 'desc')
    .execute();
});

/** __An_item__ in the sidebar. */
export type __Item__Summary = Awaited<ReturnType<typeof get__Name__>>[number];

/** Those of the __name__ with a photo, newest first, each with its file: the public page's. */
export const get__Name__Photos = query(async () => {
  const rows = await getDatabase()
    .selectFrom('__name__')
    .selectAll()
    .where('fileId', 'is not', null)
    .orderBy('date', 'desc')
    .execute();
  return await getFiles().attach(rows, 'fileId', ['2048x2048']);
});

/** __An_item__ by its id, with its file; a 404 if there is none. */
const get__Item__Row = async (id: string) => {
  const row = await getDatabase().selectFrom('__name__').selectAll().where('id', '=', id).executeTakeFirst();
  if (!row) {
    error(404, 'Not found', { code: ErrorCode.notFound });
  }
  const [item] = await getFiles().attach([row], 'fileId');
  return item;
};

/** __An_item__, as its editor edits it: with its file. */
export type __Item__ = Awaited<ReturnType<typeof get__Item__Row>>;

/** __An_item__ by its id, for its editor. */
export const get__Item__ = query(v.string(), async (id) => {
  await assertRole('admin');
  return await get__Item__Row(id);
});

/** Refreshes the __name__, in the sidebar and on the public page. */
const refresh__Name__ = () => {
  void get__Name__().refresh();
  void get__Name__Photos().refresh();
};

/** Adds __an_item__ for `date`, with no caption or photo yet, numbered after the last one. */
export const create__Item__ = command(
  v.object({
    id: IdSchema,
    date: v.string(),
  }),
  async ({ id, date }) => {
    await assertRole('admin');
    await getDatabase()
      .transaction()
      .execute(async (db) => {
        const { last } = await db
          .selectFrom('__name__')
          .select((eb) => eb.fn.max<number | null>('number').as('last'))
          .executeTakeFirstOrThrow();
        await db
          .insertInto('__name__')
          .values({ id, date, caption: '', fileId: null, number: (last ?? 0) + 1 })
          .execute();
      });
    refresh__Name__();
  },
);

/**
 * Saves __an_item__'s changed fields (a new photo already uploaded, `null` for none), and refreshes it and the list.
 * A photo it no longer has is deleted with the server's unused files.
 */
export const save__Item__ = command(
  v.object({
    id: v.string(),
    number: v.optional(v.number()),
    date: v.optional(v.string()),
    caption: v.optional(v.string()),
    fileId: v.optional(v.nullable(v.string())),
  }),
  async ({ id, ...changes }) => {
    await assertRole('admin');
    if (hasKeys(changes)) {
      await getDatabase().updateTable('__name__').set(changes).where('id', '=', id).execute();
      void get__Item__(id).refresh();
      refresh__Name__();
    }
  },
);

/** Deletes __an_item__, and refreshes the list. */
export const delete__Item__ = command(v.object({ id: v.string() }), async ({ id }) => {
  await assertRole('admin');
  await getDatabase().deleteFrom('__name__').where('id', '=', id).execute();
  refresh__Name__();
});
