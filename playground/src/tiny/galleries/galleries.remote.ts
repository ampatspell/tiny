import { error } from '@sveltejs/kit';
import { command, query } from '$app/server';
import * as v from 'valibot';
import { getDatabase } from '../locals';

/** A gallery, as its editor edits it. */
export type Gallery = {
  id: string;
  title: string;
  permalink: string;
};

/** A gallery in the sidebar's list. */
export type GallerySummary = {
  id: string;
  title: string;
  permalink: string;
};

/** All galleries, for the sidebar. */
export const getGalleries = query(async (): Promise<GallerySummary[]> => {
  return await getDatabase().selectFrom('galleries').select(['id', 'title', 'permalink']).orderBy('title').execute();
});

/** One gallery, for its editor. */
export const getGallery = query(v.string(), async (id): Promise<Gallery> => {
  const gallery = await getDatabase()
    .selectFrom('galleries')
    .select(['id', 'title', 'permalink'])
    .where('id', '=', id)
    .executeTakeFirst();
  if (!gallery) {
    error(404, 'Not found');
  }
  return gallery;
});

/** Saves a gallery, as edited, and refreshes it and the list. */
export const saveGallery = command(
  v.object({ id: v.string(), title: v.string(), permalink: v.string() }),
  async ({ id, title, permalink }) => {
    await getDatabase().updateTable('galleries').set({ title, permalink }).where('id', '=', id).execute();
    await Promise.all([getGallery(id).refresh(), getGalleries().refresh()]);
  },
);

/** Deletes a gallery, and refreshes the list. */
export const deleteGallery = command(v.object({ id: v.string() }), async ({ id }) => {
  await getDatabase().deleteFrom('galleries').where('id', '=', id).execute();
  await getGalleries().refresh();
});
