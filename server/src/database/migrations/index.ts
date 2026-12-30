import type { Migration } from 'kysely/migration';
import * as users from './20261207233722_users.js';
import * as files from './20261209182359_files.js';
import * as jobs from './20261230115139_jobs.js';
import * as jobSteps from './20261230192350_job_steps.js';

/**
 * The server's own migrations, keyed by name: their file name, `<timestamp>_<description>`
 * (UTC, `YYYYMMDDHHMMSS`). Kysely runs migrations in name order, the app's included.
 */
export const migrations: Record<string, Migration> = {
  '20261207233722_users': users,
  '20261209182359_files': files,
  '20261230115139_jobs': jobs,
  '20261230192350_job_steps': jobSteps,
};
