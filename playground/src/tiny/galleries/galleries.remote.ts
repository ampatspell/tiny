import { error } from '@sveltejs/kit';
import { command, query } from '$app/server';
import * as v from 'valibot';
import { getDatabase, getFiles } from '../locals';
import { hasKeys } from '@tiny/admin/utils/object';
import {
  arrayChanges,
  createId,
  handleArrayChanges,
  type ExpressionBuilder,
  type OperandExpression,
  type SqlBool,
} from '@tiny/admin/server';
import type { Kysely } from 'kysely';
import type { DB } from '../database';
import { isTruthy } from '@tiny/admin/utils/array';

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
  const fileIds = galleryFiles.map((file) => file.fileId).filter(isTruthy);
  const files = await getFiles().byIds(fileIds);

  return {
    ...gallery,
    files: galleryFiles.map((base) => {
      return {
        ...base,
        file: files.find((file) => file.id === base.fileId),
      };
    }),
  };
};

export type Gallery = NonNullable<Awaited<ReturnType<typeof getGalleryBy>>>;

/** A gallery by its id, with its files, for its editor. */
export const getGallery = query(v.string(), async (id) => {
  const gallery = await getGalleryBy((where) => where('id', '==', id));
  if (!gallery) {
    error(404, 'Not found');
  }
  return gallery;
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

/** Of `fileIds`, those no gallery has, each once. */
const unusedFiles = async (db: Kysely<DB>, fileIds: string[]) => {
  const ids = [...new Set(fileIds)];
  if (ids.length === 0) {
    return [];
  }
  const used = await db.selectFrom('galleryFiles').select('fileId').where('fileId', 'in', ids).execute();
  const usedIds = new Set(
    used.map((file) => {
      return file.fileId;
    }),
  );
  return ids.filter((fileId) => {
    return !usedIds.has(fileId);
  });
};

/**
 * Deletes the files with `fileIds`: those `unusedFiles()` found once their galleries' rows were gone. After those, so
 * that a failure leaves unused files, not galleries without them.
 */
const destroyFiles = async (fileIds: string[]) => {
  const files = getFiles();
  for (const fileId of fileIds) {
    await files.destroy(fileId);
  }
};

/**
 * Saves a gallery's changed fields and its files' changes (their files already uploaded), deletes the files it no
 * longer has (those no other gallery has), and refreshes it and the list.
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
    const unused = await getDatabase()
      .transaction()
      .execute(async (db) => {
        // The files of the items deleted, and those replaced in the items updated
        const removed: string[] = [];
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
            if (updates.fileId !== undefined) {
              const item = await db
                .selectFrom('galleryFiles')
                .select('fileId')
                .where('id', '=', itemId)
                .where('galleryId', '=', id)
                .executeTakeFirst();
              if (item && item.fileId !== updates.fileId) {
                removed.push(item.fileId);
              }
            }
            await db
              .updateTable('galleryFiles')
              .set(updates)
              .where('id', '=', itemId)
              .where('galleryId', '=', id)
              .execute();
          },
          deleted: async (itemId) => {
            const item = await db
              .deleteFrom('galleryFiles')
              .where('id', '=', itemId)
              .where('galleryId', '=', id)
              .returning('fileId')
              .executeTakeFirst();
            if (item) {
              removed.push(item.fileId);
            }
          },
        });
        // After the items added: a file moved from one item to another is still used
        return await unusedFiles(db, removed);
      });
    await destroyFiles(unused);
    await Promise.all([getGallery(id).refresh(), getGalleries().refresh()]);
  },
);

/** Deletes a gallery and its files (those no other gallery has), and refreshes the list. */
export const deleteGallery = command(v.object({ id: v.string() }), async ({ id }) => {
  const unused = await getDatabase()
    .transaction()
    .execute(async (db) => {
      const items = await db.selectFrom('galleryFiles').select('fileId').where('galleryId', '=', id).execute();
      // Its `galleryFiles` go with it (`on delete cascade`)
      await db.deleteFrom('galleries').where('id', '=', id).execute();
      return await unusedFiles(
        db,
        items.map((item) => {
          return item.fileId;
        }),
      );
    });
  await destroyFiles(unused);
  await getGalleries().refresh();
});
