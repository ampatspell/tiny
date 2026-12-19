import type { Kysely } from 'kysely';

export const up = async (db: Kysely<unknown>) => {
  await db.schema
    .createTable('galleries')
    .addColumn('id', 'text', (column) => column.primaryKey().notNull())
    .addColumn('name', 'text', (column) => column.notNull())
    .addColumn('permalink', 'text', (column) => column.notNull())
    .addColumn('aspect_ratio', 'text', (column) => column.notNull().defaultTo('3x2'))
    .addColumn('description', 'text', (column) => column.notNull().defaultTo(''))
    .execute();

  // A blank one is none, which any number of galleries may have
  await db.schema
    .createIndex('galleries_permalink_unique')
    .on('galleries')
    .column('permalink')
    .unique()
    .where('permalink', '<>', '')
    .execute();

  await db.schema
    .createTable('gallery_files')
    .addColumn('id', 'text', (column) => column.primaryKey().notNull())
    .addColumn('gallery_id', 'text', (column) => column.notNull().references('galleries.id').onDelete('cascade'))
    .addColumn('name', 'text', (column) => column.notNull())
    .addColumn('position', 'integer', (column) => column.notNull())
    .addColumn('file_id', 'text', (column) => column.notNull().references('files.id').onDelete('cascade'))
    .execute();
};

export const down = async (db: Kysely<unknown>) => {
  await db.schema.dropTable('gallery_files').execute();
  await db.schema.dropTable('galleries').execute();
};
