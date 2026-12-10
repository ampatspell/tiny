import { error } from '@sveltejs/kit';
import { command, query } from '$app/server';
import * as v from 'valibot';
import { hasKeys } from '@tiny/backend/utils/object';
import {
  arrayChanges,
  createId,
  getDatabase,
  getFiles,
  handleArrayChanges,
  type ExpressionBuilder,
  type OperandExpression,
  type SqlBool,
} from '@tiny/backend/server';
import type { DB } from '../../database';
import { ErrorCode } from '@tiny/backend/errors';

/** A gallery in the sidebar's list. */
export type GallerySummary = {
  id: string;
  name: string;
  permalink: string;
};

/** All galleries, for the sidebar. */
export const getGalleries = query(async (): Promise<GallerySummary[]> => {
  return await getDatabase().selectFrom('galleries').select(['id', 'name', 'permalink']).orderBy('name').execute();
});

const getGalleryBy = async (where: (b: ExpressionBuilder<DB, 'galleries'>) => OperandExpression<SqlBool>) => {
  const db = getDatabase();
  const gallery = await db.selectFrom('galleries').where(where).selectAll().executeTakeFirst();
  if (!gallery) {
    return;
  }
  const galleryFiles = await db.selectFrom('galleryFiles').where('galleryId', '==', gallery.id).selectAll().execute();
  return { ...gallery, files: await getFiles().attach(galleryFiles, 'fileId') };
};

export type Gallery = NonNullable<Awaited<ReturnType<typeof getGalleryBy>>>;

/** A gallery by its id, with its files, for its editor. */
export const getGallery = query(v.string(), async (id) => {
  const gallery = await getGalleryBy((where) => where('id', '==', id));
  if (!gallery) {
    error(404, 'Not found', { code: ErrorCode.notFound });
  }
  return gallery;
});

/** A gallery by its permalink, with its files in order, for its public page. */
export const getPublicGallery = query(v.string(), async (permalink) => {
  const gallery = await getGalleryBy((where) => where('permalink', '==', permalink));
  if (!gallery) {
    error(404, 'Not found', { code: ErrorCode.notFound });
  }
  const files = gallery.files.toSorted((a, b) => a.position - b.position);
  return { ...gallery, files };
});

/** Creates a gallery, refreshes the list, and returns its id. */
export const createGallery = command(
  v.object({
    name: v.string(),
    permalink: v.string(),
  }),
  async (values): Promise<string> => {
    const id = createId();
    await getDatabase()
      .insertInto('galleries')
      .values({ ...values, id })
      .execute();
    await getGalleries().refresh();
    return id;
  },
);

/**
 * Saves a gallery's changed fields and its files' changes (their files already uploaded), and refreshes it and the
 * list. The files it no longer has are deleted with the server's unused files.
 */
export const saveGallery = command(
  v.object({
    id: v.string(),
    name: v.optional(v.string()),
    permalink: v.optional(v.string()),
    files: v.optional(
      arrayChanges({
        name: v.string(),
        position: v.number(),
        fileId: v.string(),
      }),
    ),
  }),
  async ({ id, files, ...changes }) => {
    if (!hasKeys(changes) && !files?.length) {
      return;
    }
    await getDatabase()
      .transaction()
      .execute(async (db) => {
        if (hasKeys(changes)) {
          await db.updateTable('galleries').set(changes).where('id', '=', id).execute();
        }
        await handleArrayChanges(files, {
          added: async (file) => {
            await db
              .insertInto('galleryFiles')
              .values({ ...file, id: createId(), galleryId: id })
              .execute();
          },
          updated: async (itemId, updates) => {
            await db
              .updateTable('galleryFiles')
              .set(updates)
              .where('id', '=', itemId)
              .where('galleryId', '=', id)
              .execute();
          },
          deleted: async (itemId) => {
            await db.deleteFrom('galleryFiles').where('id', '=', itemId).where('galleryId', '=', id).execute();
          },
        });
      });
    await Promise.all([getGallery(id).refresh(), getGalleries().refresh()]);
  },
);

/** Deletes a gallery, and refreshes the list. Its files are deleted with the server's unused files. */
export const deleteGallery = command(v.object({ id: v.string() }), async ({ id }) => {
  // Its `galleryFiles` go with it (`on delete cascade`)
  await getDatabase().deleteFrom('galleries').where('id', '=', id).execute();
  await getGalleries().refresh();
});
