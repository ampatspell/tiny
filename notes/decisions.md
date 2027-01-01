# Decisions

What was decided and why, so it isn't proposed again.

## An app's tiny folder stays at src/tiny

Decided 2026-12-14: `src/tiny`, imported as `#tiny/*`, doesn't move to `src/lib/tiny`. tiny's tools read the folder by
name, as SvelteKit does `src/routes`, so it belongs beside `src/lib`, which is for code the app imports. If it ever has
to move, make the folder a setting of the Vite plugin, with `src/tiny` as its default.

## The playground's deploy takes environment variables only

Decided 2026-12-15. Dokploy deploys the playground from `playground/docker-compose.yml`, and for Compose apps it only has
environment variables. Compose's build secrets were tried and dropped.

- What the build needs goes in Compose's `build.args`, each with an `ARG` in the `Dockerfile`. What the container needs
  goes in its environment.
- Dokploy writes the variables set in its web interface to a `.env` beside the compose file, so `env_file: .env` works.
- The server's Docker Engine is kept up to date, so recent Docker features are fine to use.

## Signing in and up

Decided 2026-12-17:

- Signing out ends only that session, so there's a row for each in `user_sessions`. Raising a version number on the user
  would have signed them out everywhere.
- The first to sign up becomes an admin, on a new deploy too, and also with `signUp: false`. A code in the app's log, and
  `tiny user` in production builds, were turned down.
- The token doesn't carry the user's role, which is read from the database for each request. It did, only to reject one
  made with another role until the client renewed it: that granted nothing, and renewing while the page loaded again could
  leave it at "Your role has changed".
- New apps start with sign-up open.
- A new password takes 4 characters, not 8, and no whitespace at either end, wherever it's set: `validatePassword`.
- An email only has to look like one (`validateEmail`): valibot's check turned down real ones, such as `o'neil@…`.
- Attempts are counted in memory, as the app is one process. One email's wait stays at 10 seconds at most: longer, and a
  stranger could keep an admin out.

## Bootstrap's validate.ts gives editors only message

Decided 2026-12-18: it stays so, though an editor who signs in at `/_admin` itself may be denied. It's a starting point,
which an app changes for its own roles: the README shows how to open all of the admin to editors.

## What a form shows of a failed save

Decided 2026-12-18:

- The server doesn't name fields in an `error()`, only a `code`, and for an array's row its change's `index`: it doesn't
  know the form's fields, and they won't always match its arguments. The editor's `knownErrors` says which field it is.
- `withErrors` still rejects, so that the rest of `save` doesn't run. Only `attempt`, once around it all, shows the error.
- The last errors stay until the next save is done: cleared before it, the same one would go and come back.
- `isValid` ignores them: the same value may be free by the next save.
- The form's own is in the page's header. In the page, it pushed layouts that fill it, such as a gallery's, out of shape,
  and scrolled away with a long form.
- A list's `add` has no form: a popup beside the "Add new" button says why it failed (2026-12-27).
- A row's is a `Rejection` in the form's content, not a prop of `Form`: a resource has one form, with all of its rows.
- It's called a rejection (2026-12-22): it's why the server rejected the save, not a field's own error. What
  `form/content/rejection.svelte` shows it for is its `model`: a form's `Fields`, an array field or one of its items,
  as `fields/models` calls them.

## No checks of remote functions

Decided 2026-12-17: tiny doesn't check that remote functions assert who calls them. 0.42.0 warned of those that didn't, and
in the build, of pages whose queries reject some who may see them, read from the source. It was too fragile: ordinary code,
such as a file that exports them again or a route group's layout, got false warnings, which failed `tiny check`, and
others were missed. Fixing that took more and more code. What a remote function needs is in `backend/agents.md` instead.

## The gallery is made with Embla, not Blossom

Decided 2026-12-18, after building the same gallery with both and trying them side by side. Blossom 2.4.1 scrolls natively
on touch, but for clicks and keys it needed a scroll animation of our own: it counted "next" from where the scroll was,
and the browser's smooth scrolling starts from a standstill at each click. Its stylesheet also went missing from
production builds. Embla does the first two itself. A trackpad's swipes take a plugin, `embla-carousel-wheel-gestures`.

## Highlighted code in markdown

Decided 2026-12-22, and built: fenced code is highlighted with Shiki, in a default theme or one named where markdown is
parsed ([markdown.md](../backend/docs/markdown.md#highlighted-code)).

- Shiki, not Prism or highlight.js: it has VS Code's TextMate grammars, so Svelte highlights as in the editor, with its
  script and style, and themes are VS Code's. Its JavaScript regex engine needs no WASM, made with `forgiving: true`: all
  of Shiki's languages, 375 names with the aliases, load and highlight with it.
- Replaced on 2026-12-26, see [Markdown variants](#markdown-variants): themes by name, in
  `defineMarkdown({ highlight: { theme, themes } })`, not markdown "variants". Variants, by name,
  each with its options (`variants: { docs: { highlight: { theme: 'nord' } } }`), and given to each component as a
  `variant` prop, were built first and dropped the same day: highlighting was the only option they had, and no
  component needed the prop. If a component ever needs to know where it renders, that's an option of its own.
- Highlighted in `parse`, not as it renders: a tree parsed on the server comes highlighted, and the browser loads
  nothing of Shiki for it. A tree is for its theme; another parses again. Highlighting each token in every theme, with
  CSS variables to pick from as it renders, would let one tree render in any: decide that once an app needs it.
- On by default, in the themes of `src/tiny/theme.ts`, so that one setting is for the admin's code and the pages',
  `ayu-light` and `nord` unless they're set; `false` turns it off, everywhere or for a variant. It was off until the app
  named a theme, as first planned, then in a theme of tiny's own, Tomorrow's colors, which Shiki doesn't have, until
  2026-12-27, and in `light-plus` and `ayu-light` for a day. Shiki still loads only for a fenced block.
- A language loads the first time a block names it: an app lists no languages. `parse` is async for that.
- Each token's color is inline (`style="color:#…"`), not a class: a 40-line block's tree is about 22 KB as JSON instead
  of 2 KB, but 1.4 KB instead of 0.9 KB gzipped, as remote functions' responses are sent.
- tiny resolves a theme itself and loads it under a name of its own, `tiny-1`, …, for one of the app's: Shiki keys
  themes by `name`, and `loadTheme()` gives nothing back. A theme is typed loosely, a bundled name or any function
  resolving to an object: TypeScript types a JSON import's `type` as `string`, which Shiki's `ThemeInput` refuses. Shiki
  reads it as it loads.
- Highlighting never fails a parse: a language or theme that doesn't load, or a grammar that throws, leaves those
  blocks plain, in the theme's colors, and logs it. What didn't load is tried again by a later parse.
- `parse` reads the themes from `virtual:tiny/markdown`, so it runs only in code Vite builds: the browser, requests,
  and the app's jobs, which are in the same build. Not in a script outside it.
- Measured in the playground's build: the highlighter's chunk is 68 KB gzipped (`shiki/core` 40, the engine 24, the
  languages' and themes' names 6 and 2), a language 3 to 17 KB (`typescript` 16, `css` 13, `svelte` 3), a theme 2 to 5.

## What src/tiny defines, it defines with functions

Decided 2026-12-26: each `define…()` takes a function giving what it defines, `defineRoles(() => ({ roles: ['editor'] }))`,
so that `src/tiny`'s files are all written alike. Resources, emails and `validate.ts` were already; markdown, roles,
thumbnails and events took objects or lists. Roles are in one object with their options, not a list before them.

## What reads src/tiny: a getter, or a constant

Decided 2026-12-30. What gives a file of `src/tiny`, from a virtual module or a public one, is:

- a function, `getServer()`, `getErrors()`, `getEmails()` or `getJobDefinitions()`, for a file that can import the
  backend's server code, itself or through a component: `server.ts`, `errors.ts`, `emails.ts` and `jobs.ts`. That's an
  import cycle, and in a build the app's file may not have run yet as the backend's does: a constant would stay empty,
  with no error. It's called inside a function, never as a module loads;
- a constant, such as `roles`, for a plain definition: `roles.ts`, `thumbnails.ts`, `events.ts`, `theme.ts` and the
  others. No cycle leads back to them, and the backend works out others from them as it loads, such as `uploadRoles`.

Getters for all of them, only to be alike, were turned down: that a value has to be waited for wouldn't show, and what's
worked out as modules load would call them there, or have to be functions too. If one of the others gets such a cycle,
it becomes a getter.

## Markdown variants

Decided 2026-12-26, and built: `defineMarkdown()` takes variants by name, each with its `components`, `highlight` and
`theme` ([markdown.md](../backend/docs/markdown.md#variants)). Variants were dropped on 2026-12-22, as
highlighting was the only option they had. The website then needed components and styles for its landing page alone.

- `default` is a variant among the others, `defineMarkdown(() => ({ default: markdown({ … }), docs: markdown({ … }) }))`,
  written as emails are, with `defineEmails()` and `email()`. At first its options were beside a `variants` option, so
  the same thing was written in two ways.
- A variant's option replaces `default`'s, whole, `components` too: they aren't added to it. So a variant can leave a
  component out, or have none, such as for markdown written by visitors.
- `highlight.themes` went: a name for a theme alone is a variant with only `highlight`.
- The tree keeps its variant's name, in `data`, as it's often parsed on the server and rendered elsewhere, and a tree, as
  JSON, can't hold components.
- In the admin, a variant has only its components. The styles are the admin's, and code is always in the
  admin's themes, whatever the app's `highlight`, `false` included, so there's no `backend` variant or theme.
- `theme` is a component that markdown renders inside, so its styles are a Svelte component's, scoped by its class: they
  win over `.markdown`'s rules wherever the bundler puts them. It needs `:global(…)` for markdown's elements, which no
  component of the app's renders. A `css` option, a stylesheet imported as text (`?inline`) and rendered in a `<style>`,
  was built first and dropped the same day.
- tiny renders `.markdown` inside the theme, rather than the theme having that class on its own element: a theme has only
  what's different about it, and can't lose the base styles by leaving the class out. The price is that custom
  properties are set on `:global(.markdown)`, and that a theme can't start from nothing.
- An unknown variant is an error, not `default`: its tags would each be an "Unknown component", which hides the mistake.
- Components aren't told their variant: none needs it.

## Themes for the backend

Decided 2026-12-28: the admin is light or dark, with a switch in the dashboard, and `src/tiny/theme.ts` sets its colors
for each, and its font and text sizes ([theme.md](../backend/docs/theme.md)).

- VS Code's themes, Shiki's 65 or a file, were built first, and dropped the next day. They are made for an editor: many
  leave out what the admin needs, or have it too faint or too loud, so it took rules that measured contrast, mixes where
  none fit, and then a mapping by hand over that, with half a megabyte of generated types. Naming the colors is less to
  write than to correct what the rules pick.
- The app's developer picks the colors, and who uses the admin only light or dark.
- In `src/tiny`, as all that an app defines, and tiny's own in the backend's `theme.ts`, the only place they're written.
  For a day they were the Vite plugin's `tiny({ theme })`, which wrote them into a stylesheet as the app was built, and
  in `_tokens.scss` as well.
- A module's values are only there as it runs, so they are in a `<style>` in every page's head, which `hello.svelte`
  renders: about 0.5 KB gzipped. An app's pages have them too then, so `tokens.scss`, which set them there, went before
  it was released. Not a stylesheet at an endpoint: `/_admin` renders in the browser, so it would show without colors
  until that loads, and it would need a version in its URL. The cost is a Content Security Policy that has to allow
  inline styles.
- One is turned off with `null`, not by leaving it out: that's tiny's own, as for all else in a theme, so that changing one
  color of the dark one doesn't take the light one away.
- The names are the tokens', so there's one vocabulary, and the values any CSS, as they're only written into a rule:
  `light-dark()` of the two, as an app's pages say which with `color-scheme`, which no selector can tell. Without it, in
  browsers from before the middle of 2024, the light ones: a build doesn't see this style to rewrite it for them.
- Most colors derive from a few, so an app sets few. In the dark, what's mixed into the page is in the
  page's hue, not the text's: cream text on blue made buttons and borders a muddy gray.
- Tiny's own light colors are based on Ayu Light, as Shiki has it, since 2026-12-29: its text, error, and for the
  navigation its sidebar's and lists' grays. The page is white, not its `#fcfcfc`. Its see-through colors are written out
  as they look, as a button is filled with the text's, which is a bit darker than Ayu's `#5d6268`: that was too pale.
  Before, they were Tomorrow's.
- Tiny's own dark colors are One Monokai's, a theme of VS Code's, picked by hand: its page, text, error, sidebar
  and menus. Inputs aren't, as they're darker than the page there, and a little lighter here.
- The accent is neither's, but `#ff6660` in both, tiny's from before: a grid's selection in Tomorrow's blue was tried
  and dropped, and then One Monokai's blue in the dark too.
- In tiny's own dark colors, a regular button and a tooltip are a little lighter than the page, not filled with the text's
  color, which was a pale block. A checked checkbox and a selected day are lighter than a button, 28% to its 16%, or the
  day would look as today does.
- Cancel is a `light` button, outlined, so that it's never as loud as Delete, whatever color a button has.
- The scheme is a class on `.tiny`, whose `color-scheme` is in `tiny.scss`, not an inline style: for older browsers
  a build turns `light-dark()` into variables, set only where a stylesheet has a `color-scheme`, so in production, and
  only there, an inline one changes nothing.
- What's picked is in a cookie, `tiny-color-scheme`, since 2026-12-29, the browser's and not the user's. The server renders
  an app's own pages with it, sign-in included. In `localStorage`, as it was, they flashed in the system's colors. A
  command sets it, as Safari keeps a cookie the page sets for only 7 days. The browser reads it without asking the server:
  `/_admin` renders only there, and a prerendered page doesn't know it.
- `useColorScheme()` is public, since 2026-12-29, so that an app's pages outside `tiny.svelte` can follow what's picked, or
  have a switch of their own. `picked` is the choice, `system` included, and `current` the one that shows. The
  server doesn't know the system's, so there it's the theme's `fallback`, `light` unless it's set: an app says it once, not
  with a `??` wherever it reads `current`.
- The system's scheme isn't kept in a cookie for the server: every visitor of every app would get one, for only what's drawn
  from `current` until the page loads in the browser. The first visit would still get the `fallback`.
- Code is highlighted with both themes at once, each token's color a `light-dark()`, so that the switch needs no new
  parse. A tree of a pair is about an eighth larger. The spans are tiny's, made of Shiki's tokens: its `codeToHast` leaves
  out bold and italic for a pair, or adds two variables to each token.
- An app's pages have both too, since 2026-12-29, not only the light one, for those in `tiny.svelte`, which are light or
  dark as the admin is. A public site is only light: its pages set no `color-scheme`, which picks, so the light one shows.
  So a variant has no option for a pair of themes.
- Code in the admin has themes of its own, Shiki's, the `highlight` in `src/tiny/theme.ts`. Without it, they are
  `ayu-light`, as the light colors are Ayu's, and `nord`. `one-light`, which colors code as Tomorrow does, was the light
  one while the colors were Tomorrow's. `ayu-mirage`, and `one-dark-pro`, the closest to One Monokai, were tried too.
- An email's preview stays white, as emails are made for it.

## The app's styles may reach the admin

Decided 2026-12-29: `tiny.scss` had `all: revert` on everything in the admin, to keep the app's styles out. It's gone,
and what an app styles by element or by a global class may show in the admin, where a component doesn't set the same.

- It never kept all of them out: a more specific selector, or `!important`, won. It also undid the layout of a `.tiny`
  in another.
- A `tiny.svelte` in another only renders its children, so that an app can have one in its root layout, for its own
  pages and the admin both.
- `.tiny` has a reset of its own, rather than counting on one that the app's root layout imports: it needs nothing of
  the app, and wins over what the app styles by element. It also wins over some of Tailwind's classes, which are in a
  layer, such as those for margins: they're for the app's pages.
- `all: initial` on `.tiny` itself stays, so that nothing is inherited from the app.
- It isn't `position: fixed` over the window any more, but fills `body`, which `tiny.scss` makes a column as high as the
  window, on a page with a `.tiny` only. A root layout with nothing around the pages is required of the app: without it
  the admin's layout breaks, on purpose, with nothing in tiny to make up for it.
- Neither `.tiny` nor the admin has a height of its own, or scrolls: both are `flex: 1`, and a longer page scrolls in
  the window. What scrolls by itself, such as `Page`, a list or the navigation's items, is its component's to see to: it
  adds nothing to the height, with `position: absolute` or a `flex-basis` of `0px`.
- So `reset.scss` is only for an app's own pages. It's public and optional: `tiny generate bootstrap` imports it, as the
  pages that the other generators add are made with it, and an app can take it out.
- Considered: shadow DOM, where SvelteKit's stylesheets don't reach, and `document.activeElement` and events' targets
  are other elements; the app's CSS in a `@layer`, which still matches in the admin, or in `@scope (:root) to (.tiny)`,
  which recent browsers have only, and where `html {}` and `:root {}` match nothing; and a document of its own for the
  admin, with the site's layout in a route group, which would keep all of it out, for a page load between the two.

## Tiny's UI outside the admin

Decided 2026-12-29, for internal apps, whose own pages can look and work as the admin does: they go in `tiny.svelte`, a
component in a layout ([pages.md](../backend/docs/pages.md)).

- Not a boolean, such as `tiny({ … })`'s: in the root layout the component is for every page, as that would be, and in a
  group's for some, so that an app can have a public page with a look of its own.
- Zoom is off in it, unless it has `isZoomDisabled={false}`: tiny's inputs have small text, which iOS zooms to as they
  get the focus. A site to read turns that off, as the website does. The admin's own `tiny.svelte` disables zoom even
  when it's in the app's, so what the app picks doesn't change the admin.
- Markdown on these pages is still the app's, in `.markdown` and the variant's theme: they are the app's pages.

## What's public is a list

Decided 2026-12-23, for the website's API docs. Every file in `backend/src/lib` used to be exported, 256 modules, most of
them parts of the admin that no app imports and any change to which was a breaking one. `backend/scripts/public.ts` now
lists what is. A module is public if the docs tell apps to use it, a generator writes an import of it, or pages that an
app adds to the admin are made with it, as `page/page.svelte`, `button/button.svelte` and `placeholder.svelte`. All of
`icons` stays: an app picks its resources' icons from it, and an icon hardly changes.

The files stay where they are: tiny's own code imports them with `#lib/…`, which needs no export, so making one public is
a line in the list. Within a public module, what only tiny uses is marked `@internal`, not moved to a file of its own:
the API docs leave it out, but an app can still import it. Splitting those modules is worth it only if apps do.

Gone through on 2026-12-27, before the first release with the list. What an editor's `accessories` are made with was
added: `busy.svelte`, `confirm` and `header/button.svelte`. `useConfirm()` finds the floaters itself, so that they stay
private, with their positions, which are floating-ui's. `input`, `checkbox`, `card`, `split-view`, the dropdown and the
tooltip stay private until an app needs one: adding a module later breaks nothing.

On 2026-12-29 they were needed, for [an app's own pages](#tinys-ui-outside-the-admin): all of those but `split-view` were
added, with the floaters, their positions, `createFields()` and a form's header and actions.

## Files are classes, and the type of `files` is written by hand

Decided 2026-12-27, for the website's API page: with functions, `files.svelte.ts` showed `files` as over a hundred
lines, a remote file's shape repeated in it, and `RemoteFile` and `LocalFile` as `ReturnType` of functions that aren't
exported.

- `RemoteFile`, `RemoteFileVariant` and `LocalFile` are classes: a field, its doc and how it's worked out are in one
  place, and the class is the type. Their fields are `$derived`, not set as they're made: a file attached with only some
  of its variants has no original, so reading its `name` throws. The tags `clone` and `equals` look for are private.
- `files` stays an object of functions, as it has no state. `Files`, its type, is written out, for each function's doc.
- Other objects of functions stay as they are too, if they have no reactive state: the server's services and what's
  under them (`createAttempts`, `createLog`, `createRequestLog`, …), `events/broadcast.ts`, `utils/listeners.ts` and
  `markdown/parse.ts`. A sign-in form's `createCredentialsForm` has none but its fields': a class would be longer, and
  its type is private.

## Models say what they are

Decided 2026-12-27: a `Model` is `<Item:12 {name=messages}>` as a string, for logs. `OptionsModel` is a `Model` made with
options. What `options()` returns is only a model's `opts`, and doesn't say what it is.

- It has a `meta`, `{ name: 'Item', serialized: ['name'] }`: not a `name` and a `serialized`, which models have for
  themselves, as a file's `name` and a field's `serialized`.
- Without a `name` in it, a model is called what its class is in dev, and `Model` in a build, which shortens
  `constructor.name`. None of tiny's has one, until a build's log needs it.
- `this.defineMeta({ … })` checks `serialized` against the model's public fields. In the type of `meta`, `keyof this` would
  stop a subclass from being used as its base class, such as a `StringField` as a `Field`; a method's argument doesn't.
- `meta` is only declared in `Model`: a field there would hide a subclass's `$derived` one.
- A model has no `optionsTag`: `options()` returns what has it as it is, and a model isn't options.

## A public module's types are written out

Decided 2026-12-27, for the website's API pages, which show a type as it's written: `type FilesService = ReturnType<…>`
said nothing, and its methods and their docs were under `createFiles`. The services, `TinyServer`, `Settings`, what the
`define…()`s return and the markdown parser's types are written out now, their docs on them. Private code keeps
`ReturnType<typeof fn>`, and so do types that are `@internal`, which the API docs leave out.

A class's `$derived` field that's a `ResolvedPathname` is annotated, `readonly backend: ResolvedPathname = $derived…`:
inferred, or given to `$derived.by` as its type argument, its declaration lists each of tiny's routes.

What an app defines in `src/tiny` is a `*Definition` (`EmailDefinition`, `MarkdownDefinition`), one type for what the
`define…()` or its helper takes and returns. There's an `*Options` beside it only where tiny changes what it's given:
`defineRoles` adds the default roles, `defineEvents` a field that carries the events' types, `list` and `single` a
resource's `kind`. A default is applied where the definition is read, not in the `define…()`, if that's enough to keep
one type, as with `defineThumbnails`' `preview`.

Some types look like they need cleaning up, but are as they should be:

- The `as unknown as` casts in `list` and `single`, in `resources/define.ts`: on purpose, as the comment above them says.
- `utils/schema.ts`'s schemas and `server/array.ts`'s `arrayChanges` are hard to read in the API docs, as valibot's types
  written out. Remote functions infer their arguments from them, so they have to keep that.
- `sentrySourceMaps`' `ReturnType` is of another package's function.
- `vite/src/routes.ts` has the most `any`, but it wraps `node:fs`'s overloaded functions.
- `server/src/index.ts` has many types only because it exports the package's.

## Timestamps in the log

Decided 2026-12-29: each message tiny logs on the server starts with the time, local with its offset, or in
the time zone that's set without one, as whoever set it knows which it is.

- In dev, the local time has no offset either: the log is read where it's written.
- It's the app's time zone, `tiny({ timezone })`, not only the log's: jobs at a time of day are in it too (2026-12-30).
- There's no variable for it, as `TINY_TIME_ZONE` was for a day: it says what the app is, not where it runs, and the
  option is checked as it's built. Without the option, Node's own `TZ` sets the local one, but with one that doesn't
  exist it's UTC, and nothing says so.
- Not in the browser, whose console has times of its own, nor in what the `tiny` command prints.
- `console` isn't patched: what the app and SvelteKit log stays as it is.
- `tiny-sentry`'s own lines, `[tiny] sentry …`, have no time, on purpose: it doesn't depend on `tiny-server`, which adds
  it, and logs whether errors are reported before the time zone is set. The error itself is logged with the time.

## Users: a resource of tiny's, and a copy to extend

Decided 2026-12-31: `users()` from `@ampatspell/tiny/resources/defined/users/users` is the resource as it is, and
`tiny generate users` still copies the whole of it into an app, unlike `emails` and `jobs`.

- The copy is for an app that extends the `users` table or the resource's screen, as the playground does with a button
  that sends the welcome email. So `users()` takes only a resource's own options, nothing to add to it with.
- The two are kept the same: a fix to one goes in the other, `cli/templates/users`, too.

## Background jobs

Decided 2026-12-30, and built by 2026-12-31. [docs/jobs.md](../backend/docs/jobs.md) says how they work. Why they do:

By name:

- `startJob()` takes a job by its name only, not a function too: there's one way, each shows in the admin, and after a
  restart a name is what finds its code again. Even a small one is in `jobs.ts`.
- The same name and props are the same job, with one row: what there is now, not a history. Who got an email is for a
  table of the app's.
- The props are compared as JSON with sorted keys, by a unique index. So what a schema gives is JSON, and no `Date`. A
  job without props has the text `null`: SQLite takes each `NULL` as different.
- As the app starts, the rows' props are parsed again. Otherwise a default added in a deploy would make another job of
  the same one.
- Errors are reported without the props, which can have emails that shouldn't get to an error tracker: `context` says
  what to add.
- `tx` has to be given in a transaction. SQLite has one connection, so without it each waits for the other.
- `Services`, what a job is given, is without `jobs`: a job's type would be made of itself, which doesn't compile.

Running:

- One process, as events and sign-in attempts count on too: no locks or leases. No limit on how many jobs run at once,
  until that's a problem.
- Cancelling asks a job to stop, by its `signal`, and doesn't kill it: for that, it'd need a process or thread of its
  own.
- Three crashes in a row while a job runs, and it has failed: the app would never stay up otherwise. In dev none is
  counted, as Ctrl+C ends the process.
- `isResumed` and `retry` are opt-in, as running a job again has to be safe.
- Building opens the same database as a dev server that runs, so it leaves the jobs alone.
- What runs is kept on `globalThis`, so that after a dev reload the new server knows of a job that still runs in the
  old one.

By themselves:

- An interval is counted from the last start, kept in the row. Counted in memory, an app that's deployed daily might
  never run a daily job.
- An interval's first run is at once, so a deploy shows whether it works. A time of day waits for the next such time,
  so that a digest isn't sent as it's deployed.
- In dev they run by themselves too, since 2026-12-31. At first only `'start'` did, so that a digest couldn't go to real
  people from a copy of production's data, but a job that never ran felt like a bug. Now `sendEmail()` holds emails back
  in dev, a job's or not: only those in `devEmails` get any. It's an export of `server.ts`, not a variable of tiny's: an
  app can read one of its own there.
- Only `backup` doesn't: with production's bucket in dev's `.env`, dev's backups could become production's latest.
  That's tiny's own rule for it. An option for any job, `isManualInDev`, was tried and dropped the same day.
- Cancelling skips one run. To end a schedule, take it out of `jobs.ts`.
- One `every` for a job, not a list. No `'shutdown'`, which a crash would skip and Docker gives 10 seconds. No date of
  the month, until an app needs one.
- `Temporal` works out the times, not a library.

Steps:

- What a job has done is in named steps, not in a `state` with a schema, as was decided first: that had one place for
  how far a job is, and a job can have several tasks.
- They're rows of their own, one for each item: as JSON in the job's row, each email sent would write all of them again.
- `forEach()` goes on after an item that fails. Otherwise one bad address would keep the emails from all after it.
- There's no "exactly once": the app can be killed between doing something and noting it. `afterCrash` says which is
  worse, twice or not at all.
- A run by its `every` forgets the last one's steps, however that ended: today's digest isn't the rest of yesterday's.

tiny's own:

- `backup`, `tidy` and `thumbnails` are jobs as any other, but tiny adds them itself, and an app can't change them or
  take one out (2027-01-02). First a `jobs.ts` had to add them, with `...tiny()` and options: one that lacked it by
  mistake wasn't backed up. So their names are tiny's: an app with a job by one of them doesn't start.
- All of `backup` is set with variables, `S3_…`, `BACKUP_EVERY_HOURS` and `BACKUP_KEEP_DAYS`, none of it in `jobs.ts`
  (2027-01-02, after `every` and `keepDays` had been there on the branch). The `tiny` command needs the same bucket and
  `BACKUP_KEEP_DAYS`, in production too, where there's no source, so no `jobs.ts`. If both could say it, `tiny backup`
  could delete backups that the job is to keep. So a backup has no time of day, only an interval.
- Old backups that can't be deleted don't fail the job: its `retry` would make another backup.

A restore stops or cancels the jobs in it that hadn't ended, right before it's swapped in: they may have been done
since, and emails would be sent twice. Not as it's downloaded, as the app runs on until the swap.
