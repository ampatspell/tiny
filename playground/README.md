# playground

A sample app with tiny embedded, for working on tiny.

## The sample app

`npm run dev` at the repository root runs it at http://localhost:5173, with the admin at http://localhost:5173/_admin.
It logs each query, file operation, event sent and request (`tiny({ logging: true })`).

It has four sections:

- `message`: an index page that renders a message over a background photo;
- `galleries`: photo galleries, each with a public page at `/galleries/<permalink>`;
- `users`: user accounts and their roles;
- `daily`: a photo a day, with its public page at `/daily`.

To see a background job run its steps, start the `countdown` one at http://localhost:5173/_admin/countdown, which then
shows it in the admin's jobs. Nothing links to it.

## Docker

`docker compose up --build` here builds the playground as an app on its own and serves it at http://localhost:3000. It
installs `@ampatspell/tiny` from npm, not from this repository, at the version in `package.json`, so the playground
needs what that release offers. `npm run version` moves it with each release, and a rebuild then reinstalls. It keeps
`.tiny` (the database, the signing secret and files) in the `tiny` volume.

The app gets every variable in the `.env` beside [docker-compose.yml](docker-compose.yml), read as the container starts:
`ORIGIN`, its URL, needed over plain `http`, as at http://localhost:3000, but not behind a proxy with `https`,
`BODY_SIZE_LIMIT`, the largest upload it takes (`100M` without it, from the `Dockerfile`), `SENTRY_DSN`, which it
reports errors to, `RESEND_API_KEY` and `EMAIL_FROM`. The build uploads its source maps with `SENTRY_URL`,
`SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN`, its build args, if all three are set, in the shell or that `.env`.

Its healthcheck asks `/_public/health`, so the release installed has to have that route: without it, the container is
`unhealthy`, and Traefik doesn't route to it. An app that can't open its database is too, and waits for `npx tiny restore`
in the container's terminal. It needs Docker Engine 25 and Docker Compose 2.24, or later.

## `npx tiny`

Run the `tiny` command here with `npm run tiny` (or `npm run tiny -w playground` from the root).

What `npx tiny generate` adds to apps is in the CLI's [templates](../cli/templates), not here. The playground's
sections began as those templates; a change to one, to reach apps, is made in the template.
