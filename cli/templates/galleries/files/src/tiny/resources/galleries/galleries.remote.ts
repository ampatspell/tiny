import { error } from '@sveltejs/kit';
import { command, query } from '$app/server';
import * as v from 'valibot';
import { aspectRatios, type AspectRatio } from '@ampatspell/tiny/utils/aspect-ratio';
import { hasKeys } from '@ampatspell/tiny/utils/object';
import { IdSchema } from '@ampatspell/tiny/utils/schema';
import {
  arrayChanges,
  assertNewId,
  assertRole,
  getDatabase,
  getFiles,
  handleArrayChanges,
  isUniqueViolation,
} from '@ampatspell/tiny/server';
import { ErrorCode } from '@ampatspell/tiny/errors';

const AspectRatioSchema = v.pipe(v.string(), v.picklist(aspectRatios));

export const getGalleriesList = query(async () => {
  await assertRole('admin');
  return await getDatabase().selectFrom('galleries').select(['id', 'name', 'permalink']).orderBy('name').execute();
});

export type GallerySummary = Awaited<ReturnType<typeof getGalleriesList>>[number];

const getGalleryBy = async (column: 'id' | 'permalink', value: string) => {
  const db = getDatabase();
  const gallery = await db.selectFrom('galleries').where(column, '=', value).selectAll().executeTakeFirst();
  if (!gallery) {
    error(404, 'Not found', { code: ErrorCode.notFound });
  }
  const galleryFiles = await db
    .selectFrom('galleryFiles')
    .where('galleryId', '=', gallery.id)
    .selectAll()
    .orderBy('position')
    .execute();
  return {
    ...gallery,
    aspectRatio: gallery.aspectRatio as AspectRatio,
    files: await getFiles().attach(galleryFiles, 'fileId'),
  };
};

export type Gallery = Awaited<ReturnType<typeof getGalleryBy>>;

export const getGallery = query(v.string(), async (id) => {
  await assertRole('admin');
  return await getGalleryBy('id', id);
});

/** A gallery by its permalink, for its public page. */
export const getGalleryByPermalink = query(v.string(), async (permalink) => {
  return await getGalleryBy('permalink', permalink);
});

/** Calls `run`, turning a permalink that another gallery has into a 409. */
const withPermalinkTaken = async <T>(run: () => Promise<T>) => {
  try {
    return await run();
  } catch (err) {
    if (isUniqueViolation(err)) {
      error(409, 'Permalink is already used', { code: 'permalink-taken' });
    }
    throw err;
  }
};

export const createGallery = command(
  v.object({
    id: IdSchema,
    name: v.string(),
    permalink: v.string(),
    aspectRatio: AspectRatioSchema,
    description: v.string(),
  }),
  async (values) => {
    await assertRole('admin');
    await assertNewId('galleries', values.id);
    await withPermalinkTaken(() => {
      return getDatabase().insertInto('galleries').values(values).execute();
    });
    void getGalleriesList().refresh();
  },
);

export const saveGallery = command(
  v.object({
    id: v.string(),
    name: v.optional(v.string()),
    permalink: v.optional(v.string()),
    aspectRatio: v.optional(AspectRatioSchema),
    description: v.optional(v.string()),
    files: v.optional(
      arrayChanges({
        name: v.string(),
        position: v.number(),
        fileId: v.string(),
      }),
    ),
  }),
  async ({ id, files, ...changes }) => {
    await assertRole('admin');
    if (!hasKeys(changes) && !files?.length) {
      return;
    }
    await getDatabase()
      .transaction()
      .execute(async (db) => {
        if (hasKeys(changes)) {
          await withPermalinkTaken(() => {
            return db.updateTable('galleries').set(changes).where('id', '=', id).execute();
          });
        }
        await handleArrayChanges(files, {
          added: async (file) => {
            await db
              .insertInto('galleryFiles')
              .values({ ...file, galleryId: id })
              // Added already by a save whose reply got lost
              .onConflict((oc) => oc.column('id').doUpdateSet(file).where('galleryFiles.galleryId', '=', id))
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
    void getGallery(id).refresh();
    void getGalleriesList().refresh();
  },
);

export const deleteGallery = command(
  v.object({
    id: v.string(),
  }),
  async ({ id }) => {
    await assertRole('admin');
    await getDatabase().deleteFrom('galleries').where('id', '=', id).execute();
    void getGalleriesList().refresh();
  },
);
