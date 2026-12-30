import type { Kysely } from 'kysely';
import { currentTimestamp } from '../sql.js';

/**
 * The steps of the background jobs that have any, one row for each that a job has come to, and for each item of one
 * that goes through a list: what's done is skipped as the job goes on after it was cut short.
 */
export const up = async (db: Kysely<unknown>) => {
  await db.schema
    .createTable('job_steps')
    // Counts up, so a job's steps are in the order it came to them. Not `createId()`'s, as there can be thousands
    .addColumn('id', 'integer', (column) => column.primaryKey().notNull())
    // Deleting a job deletes its steps
    .addColumn('job_id', 'text', (column) => column.notNull().references('jobs.id').onDelete('cascade'))
    // What the job calls the step
    .addColumn('name', 'text', (column) => column.notNull())
    // Which item of the step's list it is. Empty for the step itself: SQLite takes each `NULL` as different from the
    // others, so it could have more than one row
    .addColumn('key', 'text', (column) => column.notNull().defaultTo(''))
    // `running`, `done`, `failed`, `stopped` or `unknown`
    .addColumn('status', 'text', (column) => column.notNull())
    // JSON, what the step gave, for when it's skipped; `null` for an item
    .addColumn('result', 'text')
    // The message of what it last threw, until it's `done`
    .addColumn('error', 'text')
    // How many items the step's list has; `null` for a step without one, and for an item
    .addColumn('total', 'integer')
    .addColumn('created_at', 'text', (column) => column.notNull().defaultTo(currentTimestamp()))
    .addColumn('updated_at', 'text', (column) => column.notNull().defaultTo(currentTimestamp()))
    // Also the index for a job's steps, and for a step's items
    .addUniqueConstraint('job_steps_job_id_name_key_unique', ['job_id', 'name', 'key'])
    .execute();
};

export const down = async (db: Kysely<unknown>) => {
  await db.schema.dropTable('job_steps').execute();
};
