import { command, getRequestEvent, query, requested } from '$app/server';
import * as v from 'valibot';

/** The site's settings, as their editor edits them. */
export type Settings = {
  id: string;
  title: string;
};

const ID = 'settings';

/**
 * The site's settings: the table's only row. An empty table gets one with defaults, with a fixed `id`:
 * requests racing to insert it then insert only one.
 */
export const getSettings = query(async (): Promise<Settings> => {
  const db = getRequestEvent().locals.database.db;
  const first = () => db.selectFrom('settings').select(['id', 'title']).limit(1).executeTakeFirst();
  let settings = await first();
  if (!settings) {
    await db
      .insertInto('settings')
      .values({ id: ID, title: 'Playground' })
      .onConflict((conflict) => conflict.column('id').doNothing())
      .execute();
    settings = await first();
  }
  if (!settings) {
    throw new Error('Settings were not inserted');
  }
  return settings;
});

/** Saves the site's settings, as edited, and refreshes them if asked to. */
export const saveSettings = command(v.object({ id: v.string(), title: v.string() }), async ({ id, title }) => {
  const db = getRequestEvent().locals.database.db;
  await db.updateTable('settings').set({ title }).where('id', '=', id).execute();
  await requested(getSettings, 1).refreshAll();
});
