---
'@ampatspell/tiny': minor
'@ampatspell/tiny-server': minor
'@ampatspell/tiny-vite': minor
'@ampatspell/tiny-cli': minor
---

Background jobs have names, in `src/tiny/jobs.ts`, and are kept in the database: they run at a time or by themselves, are tried again, and go on after a restart. [Jobs](https://github.com/ampatspell/tiny/blob/main/backend/docs/jobs.md) has it all.

What an app has to change:

- Breaking: `startJob({ job, error })` is `await startJob({ name, props })`, which starts a job that `jobs.ts` defines with `job({ schema, context, run })`. Its `run` is given what `job` was, then its props, and `context` is what `error` had. `tiny.d.ts` registers them, for their types: `jobs: typeof import('./jobs').default`.
- Breaking: the tables `jobs` and `job_steps` are tiny's. An app with one of its own by either name doesn't start until a migration renames it. That has to run before tiny's, so its file's name begins with an earlier time than `20261230115139`, not with today's.

What's new:

- A job runs once at a time for the same props, at a time with `at`, or by itself with `every`: `{ hours: 24 }`, `{ minutes: 15 }`, `{ day: '07:00' }`, `{ monday: '07:00' }` or `'start'`.
- `retry: { hours: 1 }` runs one that failed again, `isResumed: true` one that a deploy or a crash cut short, and `timeout` stops one that takes too long.
- Jobs run by themselves in dev too, but for `backup`: there it only runs if it's started by name.
- `steps.run()` and `steps.forEach()` remember what a job has done, so that it isn't done again, such as an email sent to the first 12 of 50.
- `getJobs()` lists the jobs, with their status, error, report and steps, and starts, cancels and deletes them. Admins are sent `job-did-change` as they go.
- `tiny generate jobs` adds a `jobs.ts`, and the jobs to the admin.
- What tiny does by itself is three jobs too: `backup`, `tidy`, which deletes unused files, and `thumbnails`. Tiny adds them to the app's own, which can't have one by any of those names. `BACKUP_EVERY_HOURS` and `BACKUP_KEEP_DAYS` still say how often, and for how long.
- `capitalize()`, from `@ampatspell/tiny/utils/string`, puts a text's first letter in upper case.
