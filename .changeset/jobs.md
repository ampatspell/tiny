---
'@ampatspell/tiny': minor
'@ampatspell/tiny-server': minor
'@ampatspell/tiny-vite': minor
'@ampatspell/tiny-cli': minor
---

Background jobs have names, in `src/tiny/jobs.ts`, and are kept in the database: they run at a time or by themselves, are tried again, and go on after a restart. [Jobs](https://github.com/ampatspell/tiny/blob/main/backend/docs/jobs.md) has it all.

What an app has to change:

- Breaking: `BACKUP_EVERY_HOURS` and `BACKUP_KEEP_DAYS` do nothing. An app is still backed up without them, and without a `jobs.ts`: each 24 hours, kept for 30 days. One that sets either to something else needs a `src/tiny/jobs.ts` with its numbers in the same update, or, if it kept backups for longer, the first one deletes those older than 30 days: `export default defineJobs(() => ({ ...tiny({ backup: { every: { hours: 12 }, keepDays: 90 } }) }))`, both from `@ampatspell/tiny/jobs`.
- Breaking: `startJob({ job, error })` is `await startJob({ name, props })`, which starts a job that `jobs.ts` defines with `job({ schema, context, run })`. Its `run` is given what `job` was, then its props, and `context` is what `error` had. `tiny.d.ts` registers them, for their types: `jobs: typeof import('./jobs').default`.
- Breaking: the tables `jobs` and `job_steps` are tiny's. An app with one of its own by either name doesn't start until a migration renames it. That has to run before tiny's, so its file's name begins with an earlier time than `20261230115139`, not with today's.
- Breaking: `tiny backup` deletes old backups only with `--keep-days <days>`.
- Breaking, for an app that only uses `@ampatspell/tiny-server`: `createTinyServer()` takes `jobs` and `s3` in place of `backups`. Without `createTinyJobs()` in its `jobs`, nothing is backed up or tidied, and missing thumbnails aren't made. `readSettings()` no longer gives `everyHours` and `keepDays`.

What's new:

- A job runs once at a time for the same props, at a time with `at`, or by itself with `every`: `{ hours: 24 }`, `{ minutes: 15 }`, `{ day: '07:00' }`, `{ monday: '07:00' }` or `'start'`.
- `retry: { hours: 1 }` runs one that failed again, `isResumed: true` one that a deploy or a crash cut short, and `timeout` stops one that takes too long.
- `steps.run()` and `steps.forEach()` remember what a job has done, so that it isn't done again, such as an email sent to the first 12 of 50.
- `getJobs()` lists the jobs, with their status, error, report and steps, and starts, cancels and deletes them. Admins are sent `job-did-change` as they go.
- `tiny generate jobs` adds them to the admin.
- What tiny does by itself is three jobs too: `backup`, `tidy`, which deletes unused files, and `thumbnails`. An app without a `jobs.ts` has them, and one with it adds them with `...tiny()`, or it isn't backed up.
- `capitalize()`, from `@ampatspell/tiny/utils/string`, puts a text's first letter in upper case.
