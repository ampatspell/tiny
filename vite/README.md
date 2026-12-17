# @ampatspell/tiny-vite

The Vite plugin that embeds tiny's backend into a SvelteKit app. It writes nothing to disk: the admin's routes, a
root layout, an error page and server hooks all reach SvelteKit as virtual files. Apps get it through `@ampatspell/tiny`,
which re-exports it as `@ampatspell/tiny/vite`.

```ts
// vite.config.ts
import { sveltekit } from '@sveltejs/kit/vite';
import { tiny } from '@ampatspell/tiny/vite';

export default defineConfig({
  plugins: [
    tiny(),
    sveltekit({
      experimental: { remoteFunctions: true },
      compilerOptions: { experimental: { async: true } },
    }),
  ],
});
```

The backend uses remote functions and `await` in components, so both flags are required. The build fails with a
clear message if either is off.

For the virtual modules' types, add to `src/app.d.ts`:

```ts
/// <reference types="@ampatspell/tiny/vite/client" />
```

## Options

| Option     | Default        | What it does                                                                              |
| ---------- | -------------- | ----------------------------------------------------------------------------------------- |
| `backend`  | `true`         | Embed the backend. `false` for the virtual modules only (the standalone backend)          |
| `routes`   | `'src/routes'` | The app's routes directory, if it isn't the default                                       |
| `logging`  | `false`        | Log each database query, file operation, event sent and request (see [Logging](#logging)) |
| `devtools` | `true`         | Svelte DevTools in the Vite DevTools dock, in `vite dev` only                             |

### Logging

`tiny({ logging })` logs what the server does, in dev and in production both, as it's part of the build: `true` for all
of it, or each scope on its own, `{ database, files, events, http }`. `database`, `files` and `events`, those sent to
browsers, are the [server's](https://github.com/ampatspell/tiny/blob/main/server/README.md#logging), `http` is each
[request](https://github.com/ampatspell/tiny/blob/main/backend/README.md#request-logging).

In dev, SvelteKit logs requests too. Its lines are dropped when `http` is set, on or off:

| `logging`                         | Queries | Files | Events | Requests | SvelteKit's requests, in dev |
| --------------------------------- | ------- | ----- | ------ | -------- | ---------------------------- |
| not set, or `false`               | no      | no    | no     | no       | yes                          |
| `true`                            | yes     | yes   | yes    | yes      | no                           |
| `{ http: true }`                  | no      | no    | no     | yes      | no                           |
| `{ database: true, files: true }` | yes     | yes   | no     | no       | yes                          |
| `{ database: true, http: false }` | yes     | no    | no     | no       | no                           |

The Vite config can tell dev and production apart, such as to log only requests in production:

```ts
export default defineConfig(({ command }) => ({
  plugins: [tiny({ logging: command === 'build' ? { http: true } : true }), sveltekit()],
}));
```

SvelteKit has no option to turn its lines off, so the plugin drops them from Vite's logger by how they look: if a
release of it changes that, they show again, beside tiny's.

## What it adds to the app

- **Admin routes.** The backend's `src/routes/_admin` and `src/routes/_public` trees appear in the app at
  `src/routes/_admin/` and `src/routes/_public/`. Each virtual file wraps the real one (`<Component {...props} />`, or
  `export *` for `.ts`), so the code stays in `@ampatspell/tiny`. In dev, route files added to or removed from the backend
  are picked up live.
- **Root layout.** The app's root `+layout.svelte` is wrapped in the backend's, so every page renders inside it. An app
  without one gets one.
- **Error page.** An app without a root `+error.svelte` gets the backend's.
- **Server hooks.** An app without `src/hooks.server.{ts,js}` gets one that calls `createTiny()`. An app with its own
  hooks calls it itself (see [backend](https://github.com/ampatspell/tiny/blob/main/backend/README.md#server)).
- **Client hooks.** An app without `src/hooks.client.{ts,js}` gets one that exports the backend's `handleError`, from
  `@ampatspell/tiny/client`. An app with its own exports it, or calls it from its own (see
  [backend](https://github.com/ampatspell/tiny/blob/main/backend/README.md#errors-module)).
- **Email components.** Every `.svelte` file in `src/tiny/emails` is compiled with `css="injected"`, so the server's
  `render()` gives its styles in `head`, for `renderEmail` to inline. They are only loaded on the server, so in dev an
  edit to them, or to `src/tiny/emails.ts`, sends the browser `tiny:emails`, and the backend refreshes its queries.
- **Server-only module.** `src/tiny/server.ts`, and `virtual:tiny/server`, which exports it, fail to load in the
  browser, in dev and in the build: they are for server code, and may hold secrets.
- **Vite config.** `@ampatspell/tiny` is compiled by the app's Vite (`ssr.noExternal`, excluded from `optimizeDeps`), as
  it ships uncompiled `.svelte`. `@ampatspell/tiny-server` stays external in SSR, as better-sqlite3's native binding can't be
  bundled. The backend's real directory is added to `server.fs.allow`, for when it is linked from a workspace.

### Remote functions

Anyone can call a remote function, signed in or not, so in dev and in the build the plugin warns of:

- each `query`, `command` and `form` that doesn't wait for an assert: `assertUser()`, `assertRole()` or `assertId()` from
  `@ampatspell/tiny/server`, itself or in a function of the same file it waits for. A function of the app's own from
  another file counts if its name starts with `assert`, such as `assertEditor()`;
- each of tiny's asserts that isn't waited for, such as without `await` or with `void`, in remote functions or other
  server code, such as that `assertEditor()`: it stops no one, and when it rejects, it can end the server.

```
[tiny] /app/src/tiny/resources/posts/posts.remote.ts:12
Anyone can call savePosts(), signed in or not, but only the admin uses it: start it with `await assertRole('admin')`, …
```

One meant for anyone, such as a public page's query, says so with `@public` in the comment above it:

```ts
/**
 * A gallery by its permalink, for its public page.
 *
 * @public
 * */
export const getGalleryByPermalink = query(v.string(), async (permalink) => { … });
```

The build loads the whole app, so it also knows where each is used, following what imports it up to the app's pages and
layouts, or to the admin. It says so in those warnings, and warns too of:

- one marked `@public` that only the admin uses;
- a `query` that rejects some who may see a page it's used on, such as one that starts with `assertRole('admin')` on a page
  open to anyone. Who may see a page is asked of the app's `src/tiny/validate.ts`, for someone not signed in and for each
  role.

A page may call such a query only for those it's for, such as in `{#if user?.role === 'admin'}`. The build can't tell, so
say so with `@guarded` in the comment above the query:

```ts
/** What the index page shows admins only. @guarded */
export const getDrafts = query(async () => {
  await assertRole('admin');
  …
});
```

These are warnings, but `npx tiny check`, which sets `TINY_CHECK` for the build, fails on them.

What it doesn't see:

- In dev, a file is checked once something loads it, and warned of again only when what's wrong with it changes.
- It doesn't check that an assert comes first, or on every path, nor that an `assert…` from another file asserts at all.
- It doesn't see a handler from another file, or made by a call, as in `query(guarded(async () => { … }))`, nor
  `prerender`, nor installed packages.
- Where one is used is told by file: a page that imports something else from a module that uses it counts too. Use by
  another remote function, such as to refresh it, doesn't.
- Pages aren't checked against a `validate.ts` the build can't run on its own, such as one that imports `$app/state`.

### How the routes are mirrored

SvelteKit has no API for adding routes, and finds them by reading the file system. So
[routes.ts](https://github.com/ampatspell/tiny/blob/main/vite/src/routes.ts) patches `fs`, only for the registered
paths, to make the virtual files visible to SvelteKit's route scan; the plugin's `resolveId` and `load` then serve them
to Vite.

This relies on SvelteKit's internals: test again after upgrading SvelteKit.

## Virtual modules

The backend imports these. Most are generated from the app's `src/tiny/` directory:

| Module                    | From                        | What it is                                     |
| ------------------------- | --------------------------- | ---------------------------------------------- |
| `virtual:tiny/backend`    |                             | Whether the backend is embedded                |
| `virtual:tiny/resources`  | `src/tiny/resources.ts`     | What the admin edits                           |
| `virtual:tiny/roles`      | `src/tiny/roles.ts`         | Users' roles, and which may upload files       |
| `virtual:tiny/events`     | `src/tiny/events.ts`        | Whether visitors not signed in get events      |
| `virtual:tiny/validate`   | `src/tiny/validate.ts`      | Who may see which pages                        |
| `virtual:tiny/thumbnails` | `src/tiny/thumbnails.ts`    | The thumbnails made, and which previews a file |
| `virtual:tiny/migrations` | `src/tiny/migrations/*.ts`  | The app's migrations                           |
| `virtual:tiny/emails`     | `src/tiny/emails.ts`        | The app's emails, by name                      |
| `virtual:tiny/markdown`   | `src/tiny/markdown.ts`      | The components markdown can use, by name       |
| `virtual:tiny/dashboard`  | `src/tiny/dashboard.svelte` | The admin's dashboard                          |
| `virtual:tiny/server`     | `src/tiny/server.ts`        | The app's server-only module, all its exports  |
| `virtual:tiny/errors`     | `src/tiny/errors.ts`        | What caught errors are reported with           |
| `virtual:tiny/logging`    | `tiny({ logging })`         | What the server logs                           |

Each is a module of its own: the app's resources and `validate.ts` import the backend's modules, so a module those
import can't also import them without a cycle. They are compiled in the app's build, so they can import the app's
`#lib`, stores and styles.

## DevTools

In `vite dev`, the plugin adds the [Vite DevTools](https://devtools.vite.dev/) dock with
[Svelte DevTools](https://www.npmjs.com/package/@sveltejs/vite-devtools-svelte) in it:

- **Shift+Alt+D** shows the dock (its icon starts hidden). A new browser is asked for the one-time code the dev server
  prints.
- **Alt+X**, held, is the Svelte Inspector: click an element to open its component in the editor.

Vite won't take its `devtools` option from a plugin, so
[devtools.ts](https://github.com/ampatspell/tiny/blob/main/vite/src/devtools.ts) adds the dock's plugins as Vite would.
An app that sets `devtools` in its own Vite config gets none of this. Nothing of it is in a build.

## Development

```sh
npm run build   # tsc
npm run watch   # tsc --watch
npm run check
```
