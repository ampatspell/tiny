# playground

A sample app with tiny embedded, for working on tiny; also the source of the scaffolds `npx tiny scaffolds` copies into
other apps.

## The sample app

`npm run dev` at the repository root runs it at http://localhost:5173, with the admin at http://localhost:5173/_admin.
It logs each query and file operation (`tiny({ logging: true })`).

It has three sections:

- `message`: an index page that renders a message over a background photo;
- `galleries`: photo galleries, each with a public page at `/galleries/<permalink>`;
- `users`: user accounts and their roles.

## Docker

`docker compose up --build` here builds the playground as an app on its own and serves it at http://localhost:3000. It
installs `@ampatspell/tiny` from npm, not from this repository, so the playground needs what tiny's latest release
offers. A rebuild reinstalls once tiny is released, and keeps its cached install until then. It keeps `.tiny` (the
database, the signing secret and files) in the `tiny` volume. Serving it elsewhere, set `ORIGIN` in
[docker-compose.yml](docker-compose.yml) to its URL.

## Scaffolds and `npx tiny`

Run the `tiny` command here with `npm run tiny` (or `npm run tiny -w playground` from the root).

`npx tiny scaffolds` copies the playground's files into other apps, from tiny's repository on GitHub.
[src/scaffold.json](src/scaffold.json) lists the scaffolds (see [the CLI](../cli/README.md#scaffolds) for their kinds):

- `message`, `galleries` and `users`: the sections above, each with its files, the icon it is registered with and the
  thumbnails it uses;
- `emails`: the backend's emails resource, `emails: emails()` in `resources.ts`; no files, as `bootstrap` copies the
  emails;
- `bootstrap`: tiny's defaults for a new app. It copies `src/tiny/thumbnails.ts`, `roles.ts`, `validate.ts` and
  `tiny.d.ts`, `emails.ts` with its welcome email and layout, the root layout and `src/lib/global.scss`, and [templates/README.md](templates/README.md) as the app's
  README (with its name in place of `{name}`); the CLI generates the rest.
- `docker`: [templates/Dockerfile](templates/Dockerfile) and [templates/docker-compose.yml](templates/docker-compose.yml),
  copies of the playground's own that apps get, so the playground's can change for its deployment; and the
  [.dockerignore](.dockerignore) above. It names the service after the app.

When you change a file a scaffold copies, or add one, update [src/scaffold.json](src/scaffold.json) too: what's in it is what
apps get once it's on `main`.

`npx tiny generate <name>` makes a resource from one of the playground's, renamed: `single`, `list` and `daily`, listed
in [src/generate.json](src/generate.json) (see [the CLI](../cli/README.md#generate) for its fields). When you change one of
their files, add one, or change a migration's timestamp, update [src/generate.json](src/generate.json) too.
