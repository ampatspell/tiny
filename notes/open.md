# Open

What's still to do or decide, as of 2026-12-16. Remove each once it's done.

## Releasing what's on main

`main` has 16 commits that aren't pushed or released, with fixes to who may save the message (in the playground) and
upload files (in the packages). In this order:

1. Set `BODY_SIZE_LIMIT=100M` in Dokploy: `playground/docker-compose.yml` no longer sets it, and without it uploads over
   512 KB fail.
2. Release the packages.
3. Push `main`, which deploys the playground.

The playground installs tiny from npm. Pushed before the release, it would still let anyone signed up upload files, and
editors couldn't save the message, as 0.41.0's `assertRole` checks only the first role it's given.

## Not tried yet

- Backups to S3 with a hosted service.
- The playground's own Docker image, since the changes for backups.

## Tailwind

- tiny's markdown styles could keep the bullets and numbers that Tailwind's reset takes off lists, with
  `list-style: revert` on `ul` and `ol` in `backend/src/lib/markdown/_styles.scss`. Until then, each app adds it, as
  under Tailwind in tiny's README.
- In the admin, put off. The `all: revert` in `backend/src/lib/tiny.scss` keeps it out. An app gets past that with
  `@import 'tailwindcss' important;`.
