# playground

A sample app with tiny embedded, for working on tiny.

## The sample app

`npm run dev` at the repository root runs it at http://localhost:5173, with the admin at http://localhost:5173/_admin.
It logs each query and file operation (`tiny({ logging: true })`).

It has four sections:

- `message`: an index page that renders a message over a background photo;
- `galleries`: photo galleries, each with a public page at `/galleries/<permalink>`;
- `users`: user accounts and their roles;
- `daily`: a photo a day, with its public page at `/daily`.

## Docker

`docker compose up --build` here builds the playground as an app on its own and serves it at http://localhost:3000. It
installs `@ampatspell/tiny` from npm, not from this repository, at the version in `package.json`, so the playground
needs what that release offers. `npm run version` moves it with each release, and a rebuild then reinstalls. It keeps `.tiny` (the
database, the signing secret and files) in the `tiny` volume. Serving it elsewhere, set `ORIGIN` in
[docker-compose.yml](docker-compose.yml) to its URL.

It reports errors to `SENTRY_DSN`, read as the container starts. The build uploads its source maps with `SENTRY_URL`,
`SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN`, if all three are set, the token as a build secret. Compose takes each from the
shell, or the `.env` beside `docker-compose.yml`.

## `npx tiny`

Run the `tiny` command here with `npm run tiny` (or `npm run tiny -w playground` from the root).

What `npx tiny generate` adds to apps is in the CLI's [templates](../cli/templates), not here. The playground's
sections began as those templates; a change to one, to reach apps, is made in the template.
