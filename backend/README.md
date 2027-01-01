# @ampatspell/tiny

The package an app installs to embed tiny: its admin UI, what the app's server code and pages import, and the `tiny`
command. This README and its docs are the reference for building an app with it.

To add it to an app just made with `sv create`, install it, then run `npx tiny generate bootstrap --overwrite`. In an
app with changes of its own, leave `--overwrite` out: it replaces the files the app already has (see
[cli](https://github.com/ampatspell/tiny/blob/main/cli/README.md#generate-bootstrap)).

The rest of the reference is in [docs](https://github.com/ampatspell/tiny/tree/main/backend/docs), a file for each
topic, which ships with the package, in `node_modules/@ampatspell/tiny/docs`:

| File                                                                                                             | What it covers                                                                            |
| ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| [guides/getting-started.md](https://github.com/ampatspell/tiny/blob/main/backend/docs/guides/getting-started.md) | A new app, then a list of posts, from its table to the site's page                        |
| [server.md](https://github.com/ampatspell/tiny/blob/main/backend/docs/server.md)                                 | `getTiny()` and SvelteKit's hooks, and what remote functions use                          |
| [jobs.md](https://github.com/ampatspell/tiny/blob/main/backend/docs/jobs.md)                                     | Background jobs: started, scheduled, tried again, going on after a restart                |
| [resources.md](https://github.com/ampatspell/tiny/blob/main/backend/docs/resources.md)                           | What the admin edits: list and single resources, their lists and editors                  |
| [fields.md](https://github.com/ampatspell/tiny/blob/main/backend/docs/fields.md)                                 | An editor's fields, rendering and saving them, and why a save failed                      |
| [pages.md](https://github.com/ampatspell/tiny/blob/main/backend/docs/pages.md)                                   | tiny's components, fields and popups on an app's own pages, outside the admin             |
| [models.md](https://github.com/ampatspell/tiny/blob/main/backend/docs/models.md)                                 | Classes with reactive state, and options that follow it                                   |
| [access.md](https://github.com/ampatspell/tiny/blob/main/backend/docs/access.md)                                 | Who may see which pages, and signing in and up                                            |
| [files.md](https://github.com/ampatspell/tiny/blob/main/backend/docs/files.md)                                   | Uploads, thumbnails, and images of files for an app's pages                               |
| [emails.md](https://github.com/ampatspell/tiny/blob/main/backend/docs/emails.md)                                 | Writing, sending and previewing emails                                                    |
| [markdown.md](https://github.com/ampatspell/tiny/blob/main/backend/docs/markdown.md)                             | Rendering markdown with the app's components, highlighted code, its styles, formatting it |
| [theme.md](https://github.com/ampatspell/tiny/blob/main/backend/docs/theme.md)                                   | tiny's colors, light and dark, font and sizes                                             |
| [modules.md](https://github.com/ampatspell/tiny/blob/main/backend/docs/modules.md)                               | `src/tiny/server.ts` and `errors.ts`, and the hooks they export                           |
| [events.md](https://github.com/ampatspell/tiny/blob/main/backend/docs/events.md)                                 | Events the server pushes to browsers, and between a browser's tabs                        |
| [running.md](https://github.com/ampatspell/tiny/blob/main/backend/docs/running.md)                               | Where the data is, request logging, the health check, shutting down                       |

This README has what an app defines in `src/tiny`, its types, Tailwind, tiny's design on an app's pages, and the
package's exports.

It is also a SvelteKit app of its own, to work on the admin without an app around it: see
[Development](#development). Apps embed it with the Vite plugin,
[`@ampatspell/tiny/vite`](https://github.com/ampatspell/tiny/blob/main/vite/README.md). It ships uncompiled `.svelte`
files (`svelte-package`), which the app's Vite compiles.

## Routes

| Folder                | Served at  | What it is                                                                          |
| --------------------- | ---------- | ----------------------------------------------------------------------------------- |
| `src/routes/_admin/`  | `/_admin`  | The admin UI (`ssr = false`)                                                        |
| `src/routes/_public/` | `/_public` | What anyone may load: uploads (`files`) and their thumbnails, `events` and `health` |

The root `+layout.svelte`, `+error.svelte` and `+page.ts` (a redirect to `/_admin`) belong to the standalone app only.

Route ids are the same standalone and embedded, so the backend links with plain
`resolve('/_admin/(nav)/[resource]', …)` from `$app/paths`.

## What an app defines

An app describes itself to the backend in `src/tiny/`, through these helpers:

| File               | Helper                                                       | What it defines                                                     |
| ------------------ | ------------------------------------------------------------ | ------------------------------------------------------------------- |
| `resources.ts`     | `defineResources()` from `@ampatspell/tiny/resources/define` | What the admin edits                                                |
| `roles.ts`         | `defineRoles()` from `@ampatspell/tiny/roles`                | Roles besides `visitor` and `admin`; who may upload, and sign up    |
| `events.ts`        | `defineEvents()` from `@ampatspell/tiny/events/define`       | Events the server pushes, and to whom                               |
| `validate.ts`      | `defineValidate()` from `@ampatspell/tiny/validate`          | Who may see which pages                                             |
| `thumbnails.ts`    | `defineThumbnails()` from `@ampatspell/tiny/thumbnails`      | Thumbnails made of each uploaded image                              |
| `emails.ts`        | `defineEmails()` from `@ampatspell/tiny/emails`              | The app's emails                                                    |
| `jobs.ts`          | `defineJobs()` from `@ampatspell/tiny/jobs`                  | The app's background jobs, beside tiny's own                        |
| `markdown.ts`      | `defineMarkdown()` from `@ampatspell/tiny/markdown/define`   | Markdown's variants: their components, code highlighting and themes |
| `theme.ts`         | `defineTheme()` from `@ampatspell/tiny/theme`                | tiny's colors, light and dark, font and sizes                       |
| `server.ts`        | None: a plain module                                         | What the app's server code shares, and its hooks                    |
| `errors.ts`        | None: a plain module                                         | What caught errors are reported with                                |
| `dashboard.svelte` | None: a component                                            | The admin's dashboard, in place of its placeholder                  |

The [playground](https://github.com/ampatspell/tiny/tree/main/playground/src/tiny) has an example of each.

### Types

`tiny generate bootstrap` copies the app's `src/tiny/tiny.d.ts`, which fills in `Tiny.Register` with the app's tables,
roles, thumbnails, emails, jobs, server module and events. From it, `getDatabase()` is typed with the app's tables,
`Tiny.Role` lists its roles, `Tiny.Thumbnail` its thumbnails, `Tiny.Emails` its emails and `Tiny.Jobs`
its background jobs, both with their props, `Tiny.Server` its server module's exports, and `Tiny.Events` its events,
with their data, and tiny's.

The server's tables' types are re-exported as `@ampatspell/tiny/database`.

## The app's root layout and styles

The admin renders in the app's root layout, and fills what `body` has left. Render the pages there with nothing around
them: in a `<main>` the admin isn't as high as the window, and what's beside the pages, such as a header, is beside the
admin too. What's for the site alone goes in the layout of a
[group](<https://svelte.dev/docs/kit/advanced-routing#Advanced-layouts-(group)>) with its pages, such as
`src/routes/(site)/+layout.svelte`.

The admin has a reset of its own for what's in it, and its CSS doesn't reach the app's pages. The app's global styles do
reach the admin, wherever neither its reset nor a component there sets the same: a class, such as `.card {}`, more than
an element, such as `button {}`. To keep one to the app's pages, put it under a class of their own, or in a component's
`<style>`. Fonts, colors and the like set on `body` don't reach it.

For its own pages an app can import `@ampatspell/tiny/reset.scss` in its root layout, as `tiny generate bootstrap` has it
do: no margins, `border-box` sizes, block images, inputs and buttons in the page's font, links in its color, and a
`body` that's a column at least as high as the window. It's optional, and the admin doesn't need it.

## Tailwind

An app's pages can use [Tailwind](https://tailwindcss.com) 4, set up with its Vite plugin. Import its stylesheet in the
root layout, in place of `@ampatspell/tiny/reset.scss`, which `tiny generate bootstrap` imports there:

```ts
import '../app.css'; // @import 'tailwindcss';
import '#lib/global.scss';
import '#lib/markdown.scss';
```

- Tailwind has a reset of its own, and its classes are in a cascade layer, so with tiny's too, that would win over them,
  and `mt-4` or `mx-auto` would do nothing.
- Tailwind's reset takes the bullets and numbers off lists, except for markdown's.
- What `global.scss` sets, such as `body`'s font, wins over a Tailwind class on the same element.

In the admin, an app's own components there included, only some of Tailwind's classes work, as its reset wins over them
too: `p-4` does, `mt-4` doesn't. Style those components with `<style>`.

## The preview

The admin can show the app's site beside its own pages, following them to their public ones. The last button in the
navigation opens and closes it, and so does ⌘., or Ctrl+., with the focus in the site too, unless the site handles that
itself and calls `preventDefault()`.

## Light and dark

The admin is light or dark as the system is. The dashboard has a switch, in its header, for one or the other: it's kept
in the browser, in the `tiny-color-scheme` cookie, not with the user. There's none if the app's theme has
[only one of them](https://github.com/ampatspell/tiny/blob/main/backend/docs/theme.md#only-light-or-only-dark).

An app's own components in the admin, such as its `dashboard.svelte`, follow it with tiny's design tokens
(`var(--tiny-color)`, `var(--tiny-border-color)`, …), or with `light-dark()` for a color of their own:

```css
.note {
  background: light-dark(#eef4ff, #1f2b3d);
}
```

An app sets these tokens, and the themes of highlighted code, for light and for dark in
[`src/tiny/theme.ts`](https://github.com/ampatspell/tiny/blob/main/backend/docs/theme.md).

## Tiny's design on an app's pages

tiny's design tokens are on every page of an app: its colors (`--tiny-color`, `--tiny-border-color`, …), font and sizes
(`--tiny-font-family`, `--tiny-font-size-small`, …). They are tiny's own, or those of
[`src/tiny/theme.ts`](https://github.com/ampatspell/tiny/blob/main/backend/docs/theme.md). With them, an app's pages can
look as the admin does, or use its components, such as `button/button.svelte`:

```scss
// src/lib/global.scss
body {
  color: var(--tiny-color);
  font-family: var(--tiny-font-family);
  font-size: var(--tiny-font-size);
}
```

The colors are the light ones. For dark ones too, set a `color-scheme` on `:root`: with `color-scheme: light dark` they are
dark when the system is. To follow the dashboard's switch instead, there's
[`useColorScheme()`](https://github.com/ampatspell/tiny/blob/main/backend/docs/theme.md#which-one-is-picked).
An app can change any token for its pages only, on `:root`: the admin keeps its own.

For pages made of the admin's components, forms and popups included, such as an internal app's, wrap them in
`tiny.svelte`: see [pages.md](https://github.com/ampatspell/tiny/blob/main/backend/docs/pages.md).

## Exports

The modules listed in [scripts/public.ts](https://github.com/ampatspell/tiny/blob/main/backend/scripts/public.ts) are
exported, each by its path in `src/lib`: `src/lib/form/form.svelte` is `@ampatspell/tiny/form/form.svelte`,
`src/lib/utils/array.ts` is `@ampatspell/tiny/utils/array`. They're what the docs and the generators use, and what an
app's own pages and buttons in the admin, or in `tiny.svelte`, are made with, such as `page/page.svelte`,
`header/button.svelte` and `confirm`; all of `icons` is too. Make a page in the admin with `page/page.svelte`: on a
narrow screen, its header has the button that opens the navigation. The rest of `src/lib` is tiny's own, and can't be
imported.

[scripts/exports.ts](https://github.com/ampatspell/tiny/blob/main/backend/scripts/exports.ts) writes them into
`package.json` on each build. What a public module exports only for tiny itself is marked `@internal`: it may change
without notice.

Each `.d.ts` in `dist` has a declaration map pointing to its file in `src/lib`, which the package ships, so an editor's
go-to-definition on an import from `@ampatspell/tiny` opens the source instead.

## Development

The backend runs as a SvelteKit app of its own, without an app around it: `npm run dev:backend` from the repository
root serves it at http://localhost:5174. In its folder:

```sh
npm run dev       # the standalone app
npm run build     # svelte-package, then package.json exports, then publint
npm run build:dev # the same, without publint, and keeping dist: what the root's `npm run dev` builds first
npm run watch
npm run check
```

`build` empties `dist` first; `build:dev` and `watch` write over it instead. An editor's Svelte language server that
looks up `@ampatspell/tiny` while `dist` is empty doesn't look again, and shows "Cannot find module" until it restarts.
A new export it doesn't see either: restart it then (Svelte: Restart Language Server).
