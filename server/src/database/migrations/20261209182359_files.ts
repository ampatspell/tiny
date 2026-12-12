import type { Kysely } from 'kysely';
import { currentTimestamp } from '../sql.js';

/**
 * Files stored in the files directory: one row per file, with a row per variant of it in
 * `file_variants`.
 */
export const up = async (db: Kysely<unknown>) => {
  await db.schema
    .createTable('files')
    // From `createId()`
    .addColumn('id', 'text', (column) => column.primaryKey().notNull())
    .addColumn('created_at', 'text', (column) => column.notNull().defaultTo(currentTimestamp()))
    .addColumn('updated_at', 'text', (column) => column.notNull().defaultTo(currentTimestamp()))
    .execute();

  await db.schema
    .createTable('file_variants')
    // From `createId()`
    .addColumn('id', 'text', (column) => column.primaryKey().notNull())
    // Deleting a file deletes its variants
    .addColumn('file_id', 'text', (column) => column.notNull().references('files.id').onDelete('cascade'))
    // `original` for the file as uploaded; others (e.g. images' thumbnails) made from it
    .addColumn('variant', 'text', (column) => column.notNull())
    // The variant's name (e.g. `photo.jpg`)
    .addColumn('filename', 'text', (column) => column.notNull())
    // Its MIME type (e.g. `image/jpeg`)
    .addColumn('content_type', 'text', (column) => column.notNull())
    // In bytes; `null` for a lazy thumbnail not made yet
    .addColumn('size', 'integer')
    // In pixels, for images; `null` for other files
    .addColumn('width', 'integer')
    .addColumn('height', 'integer')
    .addColumn('created_at', 'text', (column) => column.notNull().defaultTo(currentTimestamp()))
    .addColumn('updated_at', 'text', (column) => column.notNull().defaultTo(currentTimestamp()))
    // A file has each variant once; also the index for a file's variants
    .addUniqueConstraint('file_variants_file_id_variant_unique', ['file_id', 'variant'])
    .execute();
};

export const down = async (db: Kysely<unknown>) => {
  await db.schema.dropTable('file_variants').execute();
  await db.schema.dropTable('files').execute();
};
