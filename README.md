# tiny

A small, PocketBase-style backend that lives inside a SvelteKit app. Add one Vite plugin and the app gets:

- an admin UI at `/_admin` for editing the app's content;
- a SQLite database (Kysely), with migrations;
- email and password sign-in, with roles;
- file uploads, with image thumbnails;
- a `tiny` command-line tool for migrations, types, scaffolding and more.

Nothing is copied into the app: the admin's routes are served to SvelteKit as virtual files.

## Getting started

Create a SvelteKit app (the minimal template, with TypeScript, ESLint and Prettier), then add tiny to it:

```sh
npx sv@latest create my-app --template minimal --types ts --add eslint prettier --install npm
cd my-app
npm install @ampatspell/tiny
npx tiny generate bootstrap --overwrite
npx tiny generate message --overwrite
npm run dev
```

Open http://localhost:5173/_admin and sign up: the first user becomes an admin. Write a message there, and the index
page at http://localhost:5173 shows it.

`npx tiny generate bootstrap` adds `tiny()` to `vite.config.ts`, with the options the backend needs, `vitePreprocess()`
and adapter-node, and adds tiny's files to `src/tiny/`. It installs adapter-node and sass-embedded with npm, and
uninstalls adapter-auto. It denies the install scripts of better-sqlite3, @parcel/watcher and fsevents in
`allowScripts`, as each ships its binary prebuilt, so npm doesn't warn of them. `--overwrite` replaces `sv create`'s
README and layout with tiny's, without asking: leave it out in an app that has changes of its own.

It writes a `.env` too, with the variables tiny reads, such as those of the bucket for backups, to fill in. In one the
app has, it only adds those that are missing.

It also adds a section about tiny to `AGENTS.md`, and a `CLAUDE.md` that imports it, so that a coding agent such as Claude
Code knows how to build with tiny, and where its docs are. Then it runs the migrations and writes the database's types.

`npx tiny generate message` adds a resource for the index page: a message over a background photo. It copies its
files from the CLI's templates, `src/routes/+page.svelte` among them (replacing `sv create`'s), and
`src/tiny/dashboard.svelte`, which shows the message on the admin's dashboard; adds its
migration, registers it in `src/tiny/resources.ts`, then migrates and writes the types.

[Getting started](backend/docs/guides/getting-started.md) goes on from here, with a list of posts, from its table to the
site's page.

Add more with `npx tiny generate` (galleries, users, a list or single resource of your own, …), or write
your own resources (see [resources](backend/docs/resources.md)), and add tables with `npx tiny generate migration` (see
[cli](cli/README.md)).

`vite.config.ts` then looks like this:

```ts
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { tiny } from '@ampatspell/tiny/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    tiny(),
    sveltekit({
      adapter: adapter(),
      preprocess: vitePreprocess(),
      experimental: { remoteFunctions: true },
      compilerOptions: { experimental: { async: true } },
    }),
  ],
});
```

What the app keeps in `src/tiny/` is described in the [playground's README](playground/README.md).

In production, adapter-node takes the app to be at `https://` and the request's `Host`. Where it isn't, such as over plain
`http` or behind a proxy that changes `Host`, set `ORIGIN` to its URL, or SvelteKit rejects remote commands and forms as
cross-site.

## Workspaces

| Folder                              | Package                   | What it is                                                                    |
| ----------------------------------- | ------------------------- | ----------------------------------------------------------------------------- |
| [backend/](backend/README.md)       | `@ampatspell/tiny`        | The admin UI: a runnable SvelteKit app and a library, which an app installs   |
| [vite/](vite/README.md)             | `@ampatspell/tiny-vite`   | The Vite plugin that embeds the backend into an app (`@ampatspell/tiny/vite`) |
| [cli/](cli/README.md)               | `@ampatspell/tiny-cli`    | The `tiny` command (the `tiny` bin of `@ampatspell/tiny`)                     |
| [server/](server/README.md)         | `@ampatspell/tiny-server` | Server-side core: database, migrations, users, auth, files                    |
| [resend/](resend/README.md)         | `@ampatspell/tiny-resend` | Sends the app's emails with Resend: a `deliverEmail` for `src/tiny/server.ts` |
| [sentry/](sentry/README.md)         | `@ampatspell/tiny-sentry` | Reports the app's errors to Sentry or rustrak: an `onError` for each side     |
| [images/](images/README.md)         | `@ampatspell/tiny-images` | A swipeable carousel and a grid for an app's images                           |
| [playground/](playground/README.md) | `playground`              | A sample app with the backend embedded, for working on tiny                   |
| [website/](website/README.md)       | `website`                 | tiny's website, with the docs, itself an app built with tiny                  |

How they depend on each other:

```
playground → @ampatspell/tiny → @ampatspell/tiny-vite    (re-exported as @ampatspell/tiny/vite)
                              → @ampatspell/tiny-cli     (the `tiny` bin) → @ampatspell/tiny-server
                              → @ampatspell/tiny-server
           → @ampatspell/tiny-resend                       (imported by src/tiny/server.ts)
           → @ampatspell/tiny-sentry                       (imported by src/tiny/errors.ts)
           → @ampatspell/tiny-images                       (imported by the galleries' public page)
```

## Development

```sh
npm install
npm run dev
```

Open http://localhost:5173 for the playground, and http://localhost:5173/_admin for its admin. The first user to sign
up becomes an admin.

## Scripts

Run from the repository root:

| Script                       | What it does                                                                |
| ---------------------------- | --------------------------------------------------------------------------- |
| `npm run dev`                | Build the libraries, then watch them all and run the playground (port 5173) |
| `npm run dev:backend`        | Run the backend on its own, without an app around it (port 5174)            |
| `npm run dev:website`        | Build the libraries, then run the website (port 5175)                       |
| `npm run build`              | Build everything                                                            |
| `npm run check`              | Build the libraries, then type-check every package                          |
| `npm run format`             | Format with Prettier (`format:check` only checks)                           |
| `npm run lint`               | Lint with ESLint (one shared `eslint.config.js`)                            |
| `npm run flc`                | Format, check and lint; each package has its own `flc` too                  |
| `npm run tiny -w playground` | Run the `tiny` command in the playground                                    |

## Releases

Releases use [Changesets](https://github.com/changesets/changesets). All the packages (`@ampatspell/tiny` and
`@ampatspell/tiny-*`) always share one version; the playground and the website are never published.

1. With a change, run `npm run changeset`, pick patch, minor or major and write a line for the changelog. Commit the
   file it adds to `.changeset/` along with the change.
2. To release, run `npm run version` with everything committed. It bumps the versions, updates the internal dependency
   ranges and the lockfile, writes each package's `CHANGELOG.md`, and commits that as `Version packages <version>`. It
   moves the playground's and the website's ranges too, but not their versions: `privatePackages` doesn't version them.
3. Run `npm run release`. It builds the libraries, publishes them to npm, and pushes the branch along with the new
   tags. If it fails halfway, run it again: what's already published is skipped.

Notes:

- A changeset for any one package bumps them all, because they're in a `fixed` group. A minor bump takes 0.22.0 to
  0.23.0.
- A new package named `@ampatspell/tiny-*` joins the group once its folder is in the root `package.json`'s
  `workspaces`. Start it at `0.0.0`: the next `npm run version` brings it to the shared version. Add it to the
  `build:libs` and `dev` scripts too, so it's built before it's published, and to the watchers in `scripts/dev.ts`.
- For now, mark every changeset minor, fixes included, not patch. Major would jump to 1.0.0.
- For a pre-release on the `next` dist-tag, run `npx changeset pre enter next` before step 2 and commit the
  `.changeset/pre.json` it writes. Versions then come out as `0.23.0-next.0`. Run `npx changeset pre exit`, and commit
  that too, before the final release.
