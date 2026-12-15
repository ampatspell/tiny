# Plan: backup and restore to S3

Back an app's data up to an S3-compatible bucket, and restore it, onto a new server too. Today's backups
([Backups](../server/README.md#backups)) are for undoing a migration: they're on the same disk, and only of the
database.

It's an optional package, set up like Resend: `tiny generate s3`, plus a few environment variables. None of this exists
yet, and the names are suggestions.

## What gets backed up

| In `.tiny`     | Uploaded                              | Why                                                              |
| -------------- | ------------------------------------- | ---------------------------------------------------------------- |
| Database       | Yes, a full compressed copy each time | `database.backup()` already makes a consistent copy              |
| Original files | Yes, each one once                    | They never change after upload, so only new ones are sent        |
| Thumbnails     | No                                    | They can be remade from the originals (see [Restore](#restore))  |
| `backups`      | No                                    | Copies made before migrations, only useful on the same server    |
| `secret`       | No                                    | Safer out of the bucket: without it everyone just signs in again |

In the bucket:

```
<app>/files/<id>/original
<app>/database/<timestamp>.sqlite.gz
<app>/database/<timestamp>.json      the files this copy needs
```

## Backup

Runs inside the app, daily by default, and on demand with `tiny backup`:

1. Copy the database locally with `database.backup()`.
2. Upload the originals that the copy lists and the bucket doesn't have. One deleted since the copy was made is skipped.
3. Upload the database and its list of files **last**, so that any database in the bucket already has its files there.
4. Delete the local copy: left in `.tiny/backups`, it would count towards the 5 kept and push out those made before
   migrations.
5. Delete the database copies older than 30 days (the default), then the files no remaining copy needs.

Only one backup may run at a time, `tiny backup` included: step 5 of one could delete files another has just uploaded.

Failures go to `onError`, so Sentry hears about them.

## Restore

The running app has the database open, and in Docker stopping the app also closes the terminal `tiny restore` runs in.
So it takes two steps:

1. `tiny restore` lists the backups, asks for confirmation, and downloads the chosen one to a holding folder in `.tiny`.
2. The app is restarted. Before opening the database, it moves the current database (with its `-wal` and `-shm`) and
   files aside and swaps in the download. `secret` stays.

Migrations then run as usual, so an older backup is brought up to date. A new server is the same: deploy, restore,
restart.

The restored database says its thumbnails are made, but their contents aren't there, and the app only makes those whose
`size` is `null`. So the swap also sets `size` to `null` for every variant but `original`: the app then remakes them,
lazy ones when first read and the rest as it starts.

## Limits

- **Changes since the last backup are lost,** up to a day's by default. Running it hourly costs little more, as only the
  database is sent again. [Litestream](https://litestream.io) streams changes within seconds, but it's a separate
  process and doesn't cover uploaded files.
- **The bucket must be private:** the database has emails and password hashes.

## Until then

Dokploy may be able to back up volumes to S3 on a schedule: check that the installed version does. It would copy
everything each time, and the app should be stopped meanwhile so the database is consistent.

## Order of work

1. Backup: the package, `tiny generate s3` and `tiny backup`, with the schedule and how long copies are kept as options.
2. Restore: `tiny restore` and the swap at startup.
3. Try it: restore onto an empty server, thumbnails included. It isn't done until that has worked.
4. Document it in the READMEs, and tick off "Direct backup support to s3-compat targets" in `TODO.md`.
