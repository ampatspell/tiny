import { error } from '@sveltejs/kit';
import { command, query } from '$app/server';
import * as v from 'valibot';
import { getDatabase } from '../locals';
import { hasKeys } from '@tiny/admin/utils/object';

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

/** Saves a gallery's changed fields, and refreshes it and the list. */
export const saveGallery = command(
  v.object({
    id: v.string(),
    title: v.optional(v.string()),
    permalink: v.optional(v.string()),
  }),
  async ({ id, ...changes }) => {
    if (hasKeys(changes)) {
      await getDatabase().updateTable('galleries').set(changes).where('id', '=', id).execute();
      await Promise.all([getGallery(id).refresh(), getGalleries().refresh()]);
    }
  },
);

/** Deletes a gallery, and refreshes the list. */
export const deleteGallery = command(v.object({ id: v.string() }), async ({ id }) => {
  await getDatabase().deleteFrom('galleries').where('id', '=', id).execute();
  await getGalleries().refresh();
});
