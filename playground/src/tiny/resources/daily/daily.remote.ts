import { error } from '@sveltejs/kit';
import { command, query } from '$app/server';
import * as v from 'valibot';
import { hasKeys } from '@ampatspell/tiny/utils/object';
import { assertRole, createId, getDatabase, getFiles } from '@ampatspell/tiny/server';
import { ErrorCode } from '@ampatspell/tiny/errors';

/** The daily items, newest first, for the sidebar. */
export const getDaily = query(async () => {
  await assertRole('admin');
  return await getDatabase()
    .selectFrom('daily')
    .select(['id', 'number', 'date', 'caption'])
    .orderBy('date', 'desc')
    .execute();
});

/** One of the daily items in the sidebar. */
export type DailySummary = Awaited<ReturnType<typeof getDaily>>[number];

/**
 * The daily items with a photo, newest first, each with its file: the public page's.
 *
 * @public
 * */
export const getDailyPhotos = query(async () => {
  const rows = await getDatabase()
    .selectFrom('daily')
    .selectAll()
    .where('fileId', 'is not', null)
    .orderBy('date', 'desc')
    .execute();
  return await getFiles().attach(rows, 'fileId', ['2048x2048']);
});

/** A daily item by its id, with its file; a 404 if there is none. */
const getDailyItemRow = async (id: string) => {
  const row = await getDatabase().selectFrom('daily').selectAll().where('id', '=', id).executeTakeFirst();
  if (!row) {
    error(404, 'Not found', { code: ErrorCode.notFound });
  }
  const [item] = await getFiles().attach([row], 'fileId');
  return item;
};

/** A daily item, as its editor edits it: with its file. */
export type DailyItem = Awaited<ReturnType<typeof getDailyItemRow>>;

/** A daily item by its id, for its editor. */
export const getDailyItem = query(v.string(), async (id) => {
  await assertRole('admin');
  return await getDailyItemRow(id);
});

/** Refreshes the daily items, in the sidebar and on the public page. */
const refreshDaily = () => {
  void getDaily().refresh();
  void getDailyPhotos().refresh();
};

/** Adds a daily item for `date`, with no caption or photo yet, numbered after the last one, and returns its id. */
export const createDailyItem = command(
  v.object({
    date: v.string(),
  }),
  async ({ date }) => {
    await assertRole('admin');
    const id = createId();
    await getDatabase()
      .transaction()
      .execute(async (db) => {
        const { last } = await db
          .selectFrom('daily')
          .select((eb) => eb.fn.max<number | null>('number').as('last'))
          .executeTakeFirstOrThrow();
        await db
          .insertInto('daily')
          .values({ id, date, caption: '', fileId: null, number: (last ?? 0) + 1 })
          .execute();
      });
    refreshDaily();
    return id;
  },
);

/**
 * Saves a daily item's changed fields (a new photo already uploaded, `null` for none), and refreshes it and the items.
 * A photo it no longer has is deleted with the server's unused files.
 */
export const saveDailyItem = command(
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
      await getDatabase().updateTable('daily').set(changes).where('id', '=', id).execute();
      void getDailyItem(id).refresh();
      refreshDaily();
    }
  },
);

/** Deletes a daily item, and refreshes the items. */
export const deleteDailyItem = command(v.object({ id: v.string() }), async ({ id }) => {
  await assertRole('admin');
  await getDatabase().deleteFrom('daily').where('id', '=', id).execute();
  refreshDaily();
});
