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
| `theme`    | tiny's colors  | The VS Code themes the admin takes its colors from (see [Theme](#theme))                  |
| `devtools` | `true`         | Svelte DevTools in the Vite DevTools dock, in `vite dev` only                             |

### Theme

`tiny({ theme })` colors the admin with VS Code themes, for light and for dark:

```ts
tiny({ theme: { light: 'github-light', dark: 'github-dark' } });
```

- A name is one of [Shiki's themes](https://shiki.style/themes). A path to a `.json` file, from the app's root, is one of
  the app's own, such as from VS Code's "Developer: Generate Color Theme From Current Settings". It may have comments, and
  in dev a change to it shows right away. What it takes in with `include` isn't read.
- With only `light`, or only `dark`, the admin is always that, and the dashboard has no switch. Without `theme`, it has
  tiny's own colors, light and dark.

Themes leave out many colors, and have some that hardly show or that text can't be read on. So each of the admin's is the
first of these that works, and otherwise mixed from the theme's background and text, or for the accent and errors, tiny's
own:

| The admin's                                                                                                                                                          | From the theme's `colors`                                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `background-color`, `color`                                                                                                                                          | `editor.background` and `editor.foreground`, which it has to have                                                           |
| `accent-color`, `checked-background-color`                                                                                                                           | `textLink.foreground`, `button.background`, `focusBorder`, `badge.background` or `terminal.ansiBlue`                        |
| `focus-border-color`                                                                                                                                                 | `focusBorder`, or as the accent                                                                                             |
| `critical-color`                                                                                                                                                     | `errorForeground`, `editorError.foreground` or `terminal.ansiRed`                                                           |
| `button-background-color`                                                                                                                                            | `button.secondaryBackground`                                                                                                |
| `card-background-color`, `tooltip-background-color`                                                                                                                  | `editorHoverWidget.background`, `editorWidget.background` or `menu.background`                                              |
| `input-background-color`                                                                                                                                             | `input.background` or `dropdown.background`                                                                                 |
| `selected-background-color`, what's hovered too                                                                                                                      | `list.activeSelectionBackground`, `list.inactiveSelectionBackground` or `list.hoverBackground`                              |
| `navigation-background-color`, `navigation-color`                                                                                                                    | `activityBar.background` and `activityBar.foreground`, or `sideBar.background` and `sideBarTitle.foreground`, or the page's |
| `on-accent-color`, `checked-color`, `button-color`, `tooltip-color`                                                                                                  | None: what can be read on it                                                                                                |
| `border-color`, `faded-border-color`, `today-background-color`, `navigation-hover-background-color`, `navigation-active-background-color`, `navigation-border-color` | None: a little lighter, or in light darker, than what it's on                                                               |
| `faded-color`, `faded-accent-color`, `overlay-color`, `navigation-focus-border-color`                                                                                | None: the text, the accent, the page and the navigation's text, faded                                                       |

To pick some of them yourself, for one theme, give it as `{ name, colors }`:

```ts
tiny({
  theme: {
    light: 'ayu-light',
    dark: {
      name: 'ayu-mirage',
      colors: {
        'button-background-color': 'button.background',
        'card-background-color': '#1c212c',
      },
    },
  },
});
```

Each is a key of the theme's `colors`, or a CSS color, but not a `var()`. The keys are typed, as those that any of
Shiki's themes has, so that an editor suggests them; one that this theme doesn't have is an error as the app builds. In
a theme of the app's own any key goes. They are taken as they are, even if they hardly show, and the rest are picked to
go with them: with a yellow button, its label is black. A name is that of the admin's token,
`--tiny-button-background-color`, without the `--tiny-`.

The admin's highlighted code is in the same themes. They are read as the app builds: only the colors reach the browser,
and a whole theme only once there's code to highlight. In dev, code has an edited theme's colors after a reload.

### Logging

`tiny({ logging })` logs what the server does, in dev and in production both, as it's part of the build: `true` for all
of it, or each scope on its own, `{ database, files, events, http }`. `database`, `files` and `events`, those sent to
browsers, are the [server's](https://github.com/ampatspell/tiny/blob/main/server/README.md#logging), `http` is each
[request](https://github.com/ampatspell/tiny/blob/main/backend/docs/running.md#request-logging).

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
  hooks calls it itself (see [backend](https://github.com/ampatspell/tiny/blob/main/backend/docs/server.md)).
- **Client hooks.** An app without `src/hooks.client.{ts,js}` gets one that exports the backend's `handleError`, from
  `@ampatspell/tiny/client`. An app with its own exports it, or calls it from its own (see
  [backend](https://github.com/ampatspell/tiny/blob/main/backend/docs/modules.md#errors-module)).
- **Email components.** Every `.svelte` file in `src/tiny/emails` is compiled with `css="injected"`, so the server's
  `render()` gives its styles in `head`, for `renderEmail` to inline. They are only loaded on the server, so in dev an
  edit to them, or to `src/tiny/emails.ts`, sends the browser `tiny:emails`, and the backend refreshes its queries.
- **Server-only module.** `src/tiny/server.ts`, and `virtual:tiny/server`, which exports it, fail to load in the
  browser, in dev and in the build: they are for server code, and may hold secrets.
- **Stack traces.** SvelteKit trims an error's stack to the app's own code before `handleError` is given it, which leaves
  nothing of one thrown only in packages, such as in one of the backend's remote functions. The plugin has it keep the
  whole stack then, so it's logged, and reported by `onError`. It changes one line of SvelteKit's server for that: if a
  release of it changes that line, those errors are logged without a stack again.
- **Vite config.** `@ampatspell/tiny` is compiled by the app's Vite (`ssr.noExternal`, excluded from `optimizeDeps`),
  as it ships uncompiled `.svelte`. `@ampatspell/tiny-server` stays external in SSR, as better-sqlite3's native binding
  can't be bundled. The backend's real directory is added to `server.fs.allow`, for when it is linked from a workspace.

### How the routes are mirrored

SvelteKit has no API for adding routes, and finds them by reading the file system. So
[routes.ts](https://github.com/ampatspell/tiny/blob/main/vite/src/routes.ts) patches `fs`, only for the registered
paths, to make the virtual files visible to SvelteKit's route scan; the plugin's `resolveId` and `load` then serve them
to Vite.

This relies on SvelteKit's internals: test again after upgrading SvelteKit.

## Virtual modules

The backend imports these. Most are generated from the app's `src/tiny/` directory:

| Module                               | From                        | What it is                                                   |
| ------------------------------------ | --------------------------- | ------------------------------------------------------------ |
| `virtual:tiny/resources`             | `src/tiny/resources.ts`     | What the admin edits                                         |
| `virtual:tiny/roles`                 | `src/tiny/roles.ts`         | Users' roles, and which may upload files                     |
| `virtual:tiny/events`                | `src/tiny/events.ts`        | Whether visitors not signed in get events                    |
| `virtual:tiny/validate`              | `src/tiny/validate.ts`      | Who may see which pages                                      |
| `virtual:tiny/thumbnails`            | `src/tiny/thumbnails.ts`    | The thumbnails made, and which previews a file               |
| `virtual:tiny/migrations`            | `src/tiny/migrations/*.ts`  | The app's migrations                                         |
| `virtual:tiny/emails`                | `src/tiny/emails.ts`        | The app's emails, by name                                    |
| `virtual:tiny/markdown`              | `src/tiny/markdown.ts`      | Markdown's variants                                          |
| `virtual:tiny/dashboard`             | `src/tiny/dashboard.svelte` | The admin's dashboard                                        |
| `virtual:tiny/server`                | `src/tiny/server.ts`        | The app's server-only module, all its exports                |
| `virtual:tiny/errors`                | `src/tiny/errors.ts`        | What caught errors are reported with                         |
| `virtual:tiny/logging`               | `tiny({ logging })`         | What the server logs                                         |
| `virtual:tiny/theme`                 | `tiny({ theme })`           | Which of light and dark the admin has, and its code's themes |
| `virtual:tiny/theme.css`             | `tiny({ theme })`           | The admin's colors, from the themes                          |
| `virtual:tiny/theme/light`, `…/dark` | `tiny({ theme })`           | A theme that's a file of the app's own                       |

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
