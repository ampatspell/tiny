import type { Kysely } from 'kysely';
import { currentTimestamp } from '../sql.js';

/**
 * Background jobs, one row for each name and props: what there is now, not a history, as starting a job again reuses its
 * row.
 */
export const up = async (db: Kysely<unknown>) => {
  await db.schema
    .createTable('jobs')
    // From `createId()`
    .addColumn('id', 'text', (column) => column.primaryKey().notNull())
    // What `jobs.ts` calls it
    .addColumn('name', 'text', (column) => column.notNull())
    // JSON with its keys sorted, so that the same props are the same text. The text `null` for a job without any: SQLite
    // takes each `NULL` as different from the others, so it would get a row each time
    .addColumn('props', 'text', (column) => column.notNull())
    // `scheduled`, `running`, `waiting`, `stopped`, `done`, `failed`, `cancelling` or `cancelled`
    .addColumn('status', 'text', (column) => column.notNull())
    // The message of what it last threw, until it's `done`
    .addColumn('error', 'text')
    // JSON, the latest that it gave `report()`
    .addColumn('report', 'text')
    // 1 if it was last started to go on with the run before, not from its beginning
    .addColumn('is_continued', 'integer', (column) => column.notNull().defaultTo(0))
    // How many times in a row the app crashed while it ran
    .addColumn('crashes', 'integer', (column) => column.notNull().defaultTo(0))
    // When it's to start: its `at`, or when its `every` or `retry` is next due
    .addColumn('starts_at', 'text')
    // What `every` is counted from if it's later than `started_at`: when the app first had the job or was restored, or
    // the run that was skipped, which can be still to come
    .addColumn('counted_from', 'text')
    // When it was last started
    .addColumn('started_at', 'text')
    // When it last ended; `null` while it runs
    .addColumn('ended_at', 'text')
    .addColumn('created_at', 'text', (column) => column.notNull().defaultTo(currentTimestamp()))
    .addColumn('updated_at', 'text', (column) => column.notNull().defaultTo(currentTimestamp()))
    // A job is the same as another by its name and props; also the index to find one by them
    .addUniqueConstraint('jobs_name_props_unique', ['name', 'props'])
    .execute();
};

export const down = async (db: Kysely<unknown>) => {
  await db.schema.dropTable('jobs').execute();
};
