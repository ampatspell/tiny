# @ampatspell/tiny

tiny's admin UI. It is two things at once:

- **a SvelteKit app** you can run on its own, to work on the admin without an app around it;
- **a library** that apps embed with the Vite plugin, [`@ampatspell/tiny/vite`](../vite/README.md). It ships uncompiled `.svelte` files
  (`svelte-package`), which the app's Vite compiles.

```sh
npm run dev:backend   # from the repository root: standalone, at http://localhost:5174
```

## Routes

| Folder                | Served at  | What it is                                                   |
| --------------------- | ---------- | ------------------------------------------------------------ |
| `src/routes/_admin/`  | `/_admin`  | The admin UI (`ssr = false`)                                 |
| `src/routes/_public/` | `/_public` | What anyone may load: uploads (`files`) and their thumbnails |

The root `+layout.svelte`, `+error.svelte` and `+page.ts` (a redirect to `/_admin`) belong to the standalone app only.

Route ids are the same standalone and embedded, so the backend links with plain
`resolve('/_admin/(nav)/[resource]', …)` from `$app/paths`. `embedded`, from `@ampatspell/tiny/env`, tells which it is.

## Server

`@ampatspell/tiny/server` sets up the server side and gives remote functions what they need.

### Hooks

`createTiny()` opens the database once, runs pending migrations, and resolves to
`{ handle, handleError, database, files, users, auth }`. An app without its own `src/hooks.server.ts` gets one from the
plugin. An app with its own calls it there:

```ts
// src/hooks.server.ts
import { sequence } from '@sveltejs/kit/hooks';
import { createTiny } from '@ampatspell/tiny/server';

const tiny = await createTiny();

export const handle = sequence(tiny.handle, myHandle);
export const handleError = tiny.handleError;
```

- `handle` puts the `database`, `files`, `users` and `auth` services on `event.locals`.
- `handleError` logs unknown errors, and remote functions' invalid arguments, with the request that failed. It doesn't
  log `error()`s or 404s, and leaves the client SvelteKit's defaults.

Every call to `createTiny()` resolves to the same services, so server code outside a request can use
`const { database } = await createTiny()`.

The database and files are kept in `.tiny/` in the working directory: the app's root in dev, wherever `node build`
runs in production.

### In remote functions

In a remote function, a `load` or a `+server.ts` handler:

| Function                                           | What it gives                                        |
| -------------------------------------------------- | ---------------------------------------------------- |
| `getDatabase()`                                    | The database (Kysely), typed with the app's tables   |
| `getFiles()`                                       | The files service: `files.attach(rows, 'fileId')`, … |
| `getUsers()`                                       | The users service                                    |
| `getAuth()`                                        | The auth service                                     |
| `assertUser()`, `assertRole(role)`, `assertId(id)` | The signed-in user, or an error                      |

```ts
import { query } from '$app/server';
import { getDatabase } from '@ampatspell/tiny/server';

export const getGalleries = query(async () => {
  return await getDatabase().selectFrom('galleries').selectAll().execute();
});
```

## What an app defines

An app describes itself to the backend in `src/tiny/`, through these helpers:

| File            | Helper                                                       | What it defines                        |
| --------------- | ------------------------------------------------------------ | -------------------------------------- |
| `resources.ts`  | `defineResources()` from `@ampatspell/tiny/resources/define` | What the admin edits                   |
| `roles.ts`      | `defineRoles()` from `@ampatspell/tiny/roles`                | Roles besides `visitor` and `admin`    |
| `validate.ts`   | `defineValidate()` from `@ampatspell/tiny/validate`          | Who may see which pages                |
| `thumbnails.ts` | `defineThumbnails()` from `@ampatspell/tiny/thumbnails`      | Thumbnails made of each uploaded image |

The [playground](../playground/src/tiny) has an example of each.

### Resources

A resource is a section of the admin: `single` (one record, such as a site's settings) or `list` (many, such as
galleries). Each has an icon, remote `query` functions that load it, and an editor: a `ResourceEditor` subclass that
defines its fields and how it saves.

```ts
// src/tiny/resources.ts
export default defineResources(({ list, single }) => [
  single('message', {
    icon: TablerBalloon,
    edit: { load: getMessage, editor: MessageEdit },
  }),
  list('galleries', {
    icon: TablerPhoto,
    list: { load: getGalleriesList, item: { fn: (item) => ({ label: item.name, description: item.permalink }) } },
    edit: { load: getGallery, editor: GalleryEdit, defaults: { name: '', permalink: '', files: [] } },
  }),
]);
```

A list resource's `list.item` sets how each sidebar row shows its item: `{ fn }` returns the `label` and optional
`description` of the default row, `{ component }` renders the row itself, given `{ item }`. Left out, a row shows the
item's `id`.

`isHidden: true` leaves a resource out of the sidebar; its screens still open by URL.

See [message](../playground/src/tiny/resources/message) in the playground for a whole resource.

### Emails

Every email is the app's: a folder each in `src/tiny/emails`, such as `welcome/subject.svelte` and
`welcome/body.svelte`. Nothing sends them yet.

Some are sent by tiny's own features, under names it knows (`TinyEmails` from `@ampatspell/tiny/server`, which gives
each one's props). A feature whose email the app doesn't have is off: without `forgot-password`, there is no password
reset. `tiny scaffolds bootstrap` copies the playground's, with the layout they share, for the app to edit.

| Email             | Feature        | Props            |
| ----------------- | -------------- | ---------------- |
| `forgot-password` | Password reset | `{ email, url }` |

The body takes the props, and the subject the same ones, or none. Style them with `<style lang="scss">` and the
backend's tokens (see [Exports](#exports)):

```svelte
<!-- src/tiny/emails/welcome/body.svelte -->
<script lang="ts" module>
  export type Props = { name: string; url: string };
  // Sample props, for the admin's preview
  export const preview: Props = { name: 'Zeeba', url: 'http://localhost:5173/_admin' };
</script>

<script lang="ts">
  import Layout from '../layout.svelte';

  let { name, url }: Props = $props();
</script>

<Layout>
  <h1 class="title">Hi {name}</h1>
</Layout>

<style lang="scss">
  @use '@ampatspell/tiny/tokens.scss' as tiny;

  .title {
    color: tiny.$color;
  }
</style>
```

`renderEmail(email, props)` from `@ampatspell/tiny/server` resolves to `{ subject, html, text }`: the subject's text,
the body's HTML with its CSS inlined (by [juice](https://github.com/Automattic/juice)), and the body as plain text (by
[html-to-text](https://github.com/html-to-text/node-html-to-text)). `emails` has the app's emails by name, each with its
body's `preview`, and `hasEmail(name)` tells whether the app has one of tiny's. For props checked against the
components, import them:

```ts
import { renderEmail } from '@ampatspell/tiny/server';
import subject from '#tiny/emails/welcome/subject.svelte';
import body from '#tiny/emails/welcome/body.svelte';

const { subject: line, html, text } = await renderEmail({ subject, body }, { name, url });
```

The admin's **Emails** (`/_admin/emails`, for admins) lists the app's emails and tiny's, the missing ones as off, and
shows each with its `preview` props: its subject, its HTML and its text. It shadows a resource named `emails`.

The Vite plugin compiles every component in `src/tiny/emails` (the layout too) for this; a component an email imports
from elsewhere renders without its styles.

### Types

`tiny scaffolds bootstrap` copies the app's `src/tiny/tiny.d.ts`, which fills in `Tiny.Register` with the app's tables, roles and
thumbnails. From it, `getDatabase()` is typed with the app's tables, `Tiny.Role` lists its roles and `Tiny.Thumbnail`
its thumbnails.

The server's tables' types are re-exported as `@ampatspell/tiny/database`.

## Exports

Every file in `src/lib` is exported, by its path: `src/lib/card.svelte` is `@ampatspell/tiny/card.svelte`,
`src/lib/utils/array.ts` is `@ampatspell/tiny/utils/array`. [scripts/exports.ts](scripts/exports.ts) writes them into
`package.json` on each build; files and folders starting with `_` are left out.

The backend's design tokens (font, colors, borders) are Sass variables in `@ampatspell/tiny/tokens.scss`, which
`tiny.scss` publishes as `--tiny-…` custom properties. Where custom properties don't work, such as in emails, `@use` it
to compile the values in: `@use '@ampatspell/tiny/tokens.scss' as tiny;`, then `color: tiny.$color`.

## Development

```sh
npm run dev       # the standalone app
npm run build     # svelte-package, then package.json exports, then publint
npm run watch
npm run check
```
