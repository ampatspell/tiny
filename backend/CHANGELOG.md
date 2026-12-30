# @ampatspell/tiny

## 0.53.0

### Minor Changes

- 7843e87: In dev, saving a file that tiny's server is made with, such as `src/tiny/thumbnails.ts` or `emails.ts`, no longer leaves the server from before running beside the new one, with its event streams, background jobs, hourly tidying and database. It's stopped as the new one opens, as when the app shuts down, and its database is closed 10 seconds later.
- a26456e: `BACKUP_KEEP_MIGRATIONS` is gone, and `createTinyServer()`'s `keepBackups`: the latest 5 copies of the database, made before migrations, are kept.
- 2caf892: Each message tiny logs on the server starts with the time: the local time with its offset, `2026-12-29 15:29:04+02:00 [tiny] …`, or without one the time in the app's time zone set with `tiny({ timezone: 'Europe/Riga' })` in the Vite config. In dev, the local time has no offset either. With a time zone that doesn't exist, the app doesn't build, or start in dev.
- 2caf892: An object as `logging`, in `tiny()` and `createTinyServer()`, logs all but what's `false` in it: `{ database: false }` leaves out the queries. In dev, SvelteKit's own lines for requests only show with `logging: false`.
- 9b8f57f: `docs/models.md` shows how an app makes models of its own with `Model` and `OptionsModel`, from `utils/models`, and options that follow state with `getter()`, from `utils/options`.
- 024b6e3: `useColorScheme()`, from `@ampatspell/tiny/color-scheme.svelte`, tells any page of an app which color scheme is `picked`, light, dark or as the system is, and which one shows, its `current`. On the server, which doesn't know the system's, that's the `fallback` in `src/tiny/theme.ts`, `light` unless it's set. `pick()` picks one, as the dashboard's switch does.
- f85a285: The package comes with its `CHANGELOG.md`.

### Patch Changes

- Updated dependencies [7843e87]
- Updated dependencies [a26456e]
- Updated dependencies [2caf892]
- Updated dependencies [2caf892]
- Updated dependencies [f85a285]
  - @ampatspell/tiny-server@0.53.0
  - @ampatspell/tiny-cli@0.53.0
  - @ampatspell/tiny-vite@0.53.0

## 0.52.0

### Minor Changes

- ff60c39: An app can make buttons for its editors' `accessories`, and its own pages in the admin, as tiny makes its own:

  - The header's `Button`, from `@ampatspell/tiny/header/button.svelte`: an icon, with its label in a tooltip.
  - `useConfirm()`, from `@ampatspell/tiny/confirm`: asks to confirm something, in a popup.
  - `useBusy()`, from `@ampatspell/tiny/busy.svelte`: keeps the page's buttons from being pressed while something runs.

  The types `Fields`, `ArrayField` and `ArrayFieldItem` are exported from `@ampatspell/tiny/resources/editor.svelte`, for the props of an app's own components.

  In an editor's header there's a line between them and Save, Discard and Delete.

- 7bd9ac4: "Add new"'s popup is a dialog to screen readers, takes the focus when it opens, also when it's opened with Enter, and gives it back when it closes.
- d5ab7c1: Breaking: an item added to an array field has an `id` from the start, made in the browser. `handleArrayChanges`' `added` gets it with the item's values: store that one, instead of one from `createId()`. A photo added to a `FilesGrid` then stays selected once it's saved. A gallery's photos are saved again without failing when a save's reply got lost.
- f8820dd: Breaking: the admin fills the app's `body`, instead of covering the window. The app's root layout has to render the pages with nothing around them: what it has beside them, such as a header, shows beside the admin too, so what's for the site alone goes in the layout of a route group.

  Breaking: the admin no longer undoes all of the app's styles, but has a reset of its own. An app's global styles, such as a `.card {}`, also show in the admin, where neither its reset nor a component there sets the same: keep them under a class of the app's pages.

  `@ampatspell/tiny/reset.scss` is only for an app's own pages: the admin doesn't need it. It makes `body` at least as high as the window, where it was exactly as high, so that it's as high as a longer page.

  The admin's class is `.tiny`, not `.tiny-backend`. A `tiny.svelte` in another only renders its children, so one in an app's root layout is for the app's pages and the admin both.

  Markdown's faded text, borders and inline code's background are of the text's color, not black, so they show on a dark page too.

- 12665f0: An app can set tiny's colors, the admin's and those its own pages use, for light and for dark, in an optional `src/tiny/theme.ts`: `export default defineTheme(() => ({ light: { colors: { 'accent-color': '#f29718' } }, dark: { colors: { 'background-color': '#242936' } } }))`, from `@ampatspell/tiny/theme`. A name is that of a design token, without the `--tiny-`, and a value any CSS color. Those left out are tiny's own, which `defaultTheme()`, or `defaultLight()` and `defaultDark()`, give, and `defaultLightColors` and `defaultDarkColors` have, all of them.

  `dark: null` turns the dark one off, and `light: null` the light one: the admin is always the other then, and the dashboard has no switch.

  The admin's highlighted code is in Shiki's `ayu-light` and `nord`, or two others of its themes, a theme's `highlight`: `light: { highlight: 'github-light' }`. An app's pages have the light one, and those in `tiny.svelte` both, as the admin. A variant of markdown can have another `highlight`: tiny has no theme of its own anymore.

  An app can set tiny's font and text sizes there too, for light and dark both: `font: { 'font-family': …, 'font-size': '16px' }`, with `load` for the Google Fonts to load, in place of Ubuntu Mono, or `false` for none.

  All of them are tiny's design tokens (`--tiny-color`, `--tiny-border-color`, `--tiny-font-size`, …), now on every page of an app, for its pages to look as the admin does, or to use its components, such as `button/button.svelte`. They are in a `<style>` in the page's head, which a Content Security Policy has to allow. An app can change one for its pages only, on `:root`: the admin keeps its own.

  Tiny's own colors are those of Ayu Light in light, on a white page, and of One Monokai, a theme of VS Code's, in the dark, except the accent, which is the same in both. The navigation is light too, in light.

- 5e40295: Cancel is outlined, in a confirmation and in the "Add new" popup, so that what confirms stands out. A `light` button has no background of its own, but that of what it's on.
- 9f049ed: Components, and the page `tiny generate daily` makes, no longer use what Svelte 5.63 warns is deprecated: `class:` directives, now an object in `class`, and `{@const}`, now `{const … = $derived(…)}`.
- 5baac3f: The admin has dark colors, and follows the system's. A switch in the dashboard's header picks light or dark instead, for that browser, in a cookie, `tiny-color-scheme`, so that the server renders an app's pages in `tiny.svelte` with it too, unless the app's theme has only one. Its text is `--tiny-color` everywhere, a little lighter than the black it was. An app's pages have the dark colors too if they set a `color-scheme` on `:root`: without one they're light.

  Most tokens derive from a few others: changing `--tiny-color` or `--tiny-background-color`, for one, changes the borders and the faded text with it. A regular button and a tooltip have tokens of their own, `--tiny-button-background-color`, `--tiny-tooltip-background-color`, …: in the dark they are a little lighter than the page. A checked checkbox and a calendar's selected day are too, with `--tiny-checked-background-color`. So are inputs, and what looks like one, such as a dropdown: `--tiny-input-background-color`. A popup's is `--tiny-card-background-color`.

- 3b3d4bb: Every color of the admin is a design token: the navigation's (`--tiny-navigation-background-color`, …), a tooltip's (`--tiny-tooltip-background-color`, …), `--tiny-overlay-color`, `--tiny-backdrop-color` and `--tiny-shadow` are new. `--tiny-white-color` is now two: `--tiny-background-color`, the page's, and the text's on what's filled with `--tiny-color`, and `--tiny-on-accent-color`, the text's on `--tiny-accent-color`.

  No token is numbered: they are `--tiny-faded-color`, `--tiny-border-color` and `--tiny-faded-border-color`, `--tiny-accent-color` and `--tiny-faded-accent-color`, and `--tiny-selected-background-color` and `--tiny-today-background-color`, a calendar's today.

  The admin looks the same.

- 800b1fb: What makes something new, and can be called anywhere, is `create…`; `use…` is for what's called as a component is made. From `@ampatspell/tiny`:

  - `useAction()` is `createAction()`.
  - `useEvents()` is gone: `emitEvent()` sends an event to this browser's tabs, and `onEvent()` listens to one outside a component, where `useEvent()` can't be called.

- 5ee884b: `createFilesGridLayout()`, from `files-grid/layout.svelte`, creates a `FilesGridLayout`, and `tiny generate galleries` uses it: `readonly layout = createFilesGridLayout({ field: getter(() => this.fields.record.files) })`.
- 596b61a: Breaking: a new item's id is made in the browser. An editor's `create` is given it, `create(id)`, and returns nothing: the remote function takes it as `IdSchema`, from `utils/schema`, and stores the item with it. `assertNewId(table, id)`, from `server`, first checks that it isn't used: pressing "Add" again after the network went down now says that the item was already added, instead of adding it twice or saying that its permalink is taken. An editor's `id` is always set, and its `isNew` says whether the item is yet to be created, so `ResourceEditorData` is gone: a `transform` takes the loader's data. `createId` moved from `server` to `utils/id`, for the browser too, and `addUser` takes an `id`.
- 155151c: `dedent` is exported from `@ampatspell/tiny/utils/string`, for the server and the browser: a tag for template literals, [dedent](https://github.com/dmnd/dedent)'s, that takes off the indentation their lines share.
- af50c72: `defineRoles()`, `defineThumbnails()` and `defineEvents()` take a function, as `defineResources()` and `defineEmails()` do: `defineRoles(() => ({ roles: ['editor'], signUp: false }))`.
- 35cdf96: A form saves when only a deleted item of an array has invalid fields, such as a gallery's photo. An array field's `isValid` is whether its items are valid, without the deleted ones, and an item has an `isValid` of its own.
- 2ad64e6: The focus ring of a dropdown's first and last options is no longer cut off at the corners.
- efe9a3b: Breaking: an editor's `component` is its `page`. An editor may also have an `add`, which "Add new" shows in place of its `page`: only the fields that are needed to add an item, without a `Form`. The `galleries` template has one, `add.svelte`, with the name and permalink.
- 19b83a6: Changes that are discarded to open another item no longer show up in that one: each item opened has an editor of its own, made anew, instead of one for all of a resource's.
- 4849aca: Escape that closes a popup, such as the "Delete" confirmation, no longer clears the files grid's selection too.
- 5a8768c: Screen readers say that a field is required or invalid, and read its error and description, when its input or button gets the focus.
- 7bd9ac4: Pressed with the keyboard, a file field opens its menu by the field, not where the mouse last was.
- 79dc27a: A remote file's `variant.named()` always returns the variant, as it throws without it, so `named('2048x2048').url` needs no `?.`. `variant.find()` returns `undefined` instead of throwing, in place of `named()`'s second argument. A local file's `variant.forSize()` is removed. `RemoteFile`, its `RemoteFileVariant` and `LocalFile` are classes.
- 1b99e97: `FilesGrid`'s `aspectRatio` can also be the field that it's edited in: `<FilesGrid {layout} {aspectRatio}>`, not only its value. So can the `file` of `grid/file.svelte`: `<File file={record.file} {isSelected}>`.
- 3d94853: Breaking: `createFilesGridLayout()` always takes a `field`, and `FilesGrid` always shows the grid: leave it out for a new item with the editor's `add`, as the `galleries` template does.
- d20a25c: `FilesGrid`'s `item` snippet is also given `record`, the item's fields, `isDeleted` and `hasError`, and its `selected` snippet `record`.
- 7bd9ac4: The files in a `FilesGrid` can be reached with Tab, moved between with the arrow keys, and selected with Enter or Space. Screen readers read each one's name and whether it's selected.
- 4b09802: While the preview is open, a `FilesGrid` shows either the files or its sidebar, which opens over them from the page's header, as on a narrow screen.
- 346c817: The photos selected in a `FilesGrid` stay selected once saved, or once the changes are discarded.
- 5aa4726: A `FilesGrid`'s sidebar is on its right, and shows one form at a time: the selected photo's fields, or, while none is selected, the form's own, `general`. The page's header has the buttons, beside the editor's own: to add images and select all of them, or to delete, restore or deselect those selected. "Delete all" is gone, and `FilesGridLayout`'s `onClear` and `onRestore` with it: select all, then delete. Clicking the selected photo again clears the selection. A failed save shows the one with the error, and opens the sidebar if it's closed.
- 59b78d0: `fitWidth()` and its `Constraints`, from `@ampatspell/tiny/utils/utils`: a width within a `min` and a `max`, which leaves room for what's beside it.
- 0c8772c: The docs that ship with the package have a guide, `docs/guides/getting-started.md`: a new app, then a list of posts, from its table to the site's page. `agents.md` points coding agents to it.
- 91d0136: An editor keeps the unsaved changes to a file, and to a list, such as a gallery's photos, when something is saved in another tab or on another device: only a field whose own saved value has changed takes that one.
- e093f6c: When a list's `add` fails, a popup beside "Add new" says why, as a form does: an `error()`'s `reason` or `message`, or "Something went wrong". It used to reach only the console. One that isn't an `error()` goes to `onError` too.
- faa9d5b: `tiny()` logs everything the server does by default, as with `logging: true`: queries with their values, file operations, events and requests, in dev and in production. `logging: false` turns it off, and `logging: { http: true }`, for one, logs only requests.
- 363b45c: Markdown's styles have `--markdown-code-border-size` and `--markdown-table-border-size`, `1px` by default: the width of a code block's border, and of a table's, the lines between its cells included.
- c1cbe02: Markdown's errors, such as for a tag that isn't closed, are in tiny's font, as in the admin, semi-bold and `12px`.
- 3befd85: Markdown has variants, each with its own components, highlighted code and theme: `defineMarkdown(() => ({ default: markdown({ components, highlight, theme }), docs: markdown({ … }) }))`, rendered with `<Markdown {source} variant="docs" />` or parsed with `parse(source, { variant: 'docs' })`. An option a variant doesn't have is the `default` one's. `theme` is a Svelte component that the markdown renders inside, as its `children`, for styles over the app's `.markdown` ones. A markdown field takes a `variant`, whose components its Preview renders; the admin's styles and highlighting are the same in each.

  They replace highlight themes by name: `highlight.themes`, the `highlight` prop and `Tiny.MarkdownHighlight` are gone. The admin's code is always in the admin's themes.

- 8445d4b: The focus ring of the navigation bar's items is inset from their edges, with rounded corners.
- d3a4b56: On a narrow screen, the admin's navigation is a menu, with names beside the icons, instead of a bar beside every page. A button in the header of a `Page`, or of a list, opens it, and the preview has a button that closes it. The navigation bar scrolls when its items don't fit.
- 5733981: `notifyDidSave()`, from `@ampatspell/tiny/events/events.svelte`, has the app's other tabs, the preview and other browsers refresh, as an editor's save does: for an app's own buttons that change data.
- be1ce41: A `FilesGrid` shows which photos keep the form from being saved. When a save fails for one that isn't selected, it selects the first with an error, and scrolls to it. `grid/file.svelte` tints a photo red given `hasError`, as `tiny generate galleries` does: `<File … hasError={item.hasError} />`. An array's items and the fields have `hasError`, whether they show an error.
- 7bd9ac4: Tab stays in an open popup, such as a confirmation, instead of leaving it for the page behind it, and the arrow keys no longer change a files grid's selection behind one.
- 8bf786e: The preview closes only when its edge is dragged close to the window's, not as soon as it's narrower than it can be. Dragged close to the other side, it covers what's beside the navigation and the list, such as of galleries, to look through them in the preview. On a narrow screen, where it couldn't be opened, it covers the admin too.
- 890e07a: ⌘., or Ctrl+., shows and hides the admin's preview, from inside it too.
- e2b03a9: A line is below "Public" in the admin's navigation.
- 1c4fef0: More helpers are public, with docs: `lastObject`, `nextObject`, `prevObject`, `addObject`, `removeObject` and `removeObjectAt` (`utils/array`), `elementContainsEventTarget`, `getActiveHTMLElement`, `getActiveInputElement`, `isInputElement` and `isEscape` (`utils/dom`), `pluralize`, `withValue`, `aan` and `widow` (`utils/string`), and `px` and `recordToStyle` (`utils/style`), which now leaves out what's `undefined`.
- c753702: The link to an item's public page has an icon of its own, `tabler--external-link`, as the sun is the light theme's. `tiny generate daily` gives "Daily" a calendar, `tabler--calendar`. Both are new in `icons`.
- d6c0c4c: The link to a public page, in the header of a list or an editor, opens it in a new tab. A `Button` of type `link` does with `isNewTab`.
- 0698f9d: The new `utils/models` has two classes for an app's own models. A `Model` says what it is as a string, such as `<Counter:1 {count=0}>` in a log: its `meta`, made with `this.defineMeta({ name, serialized })`, has its name and which of its public fields it shows, both optional. An `OptionsModel` is one made with options, each a value or a `getter()`, which its fields read from `this.opts`.

  `utils/options.svelte` is now `utils/options`, and its `options()` is public: it makes the options a function was given, each a value or a `getter()`, into a read-only object that reads the value each has now.

- 80cbbc1: Breaking: `@ampatspell/tiny` exports only the modules that apps are meant to import, not every file. What the docs and the generators' templates use is still there, as are all icons, and `page/page.svelte`, `page/section.svelte`, `button/button.svelte` and `placeholder.svelte`, for an app's own pages in the admin, and `json.svelte` and `utils/set-global`, for debugging. The parts the admin itself is made of, such as `dropdown`, `floating`, `calendar` and `sidebar`, can't be imported any more. `scripts/public.ts` lists what can.

  `@ampatspell/tiny/database` has only the types of the server's tables. Gone from modules that stay, as nothing used them: `firstObject` (`utils/array`), `pick`, `split` and `hasValues` (`utils/object`), `capitalize` (`utils/string`), `QueryResponse`, `Unpack` and `Point` (`utils/utils`), and `hashCodeTag` and `noCloneTag` (`files.svelte`).

  What is public has docs, which editors show: components' props, validators, files, actions and the rest. What's marked `@internal` is for tiny itself.

- c36f469: `@ampatspell/tiny/env` is gone, and `virtual:tiny/backend` with it: its `embedded` was always `true` in an app.
- 59b78d0: The admin's lists, and a `FilesGrid`'s sidebar, are resized by dragging their edge, as the preview is. The browser remembers their widths. A `FilesGrid`'s sidebar closes when it's dragged to the right edge, and covers the files, as on a narrow screen, when it's dragged to the left one.
- cf3f65d: `ListResource` and `SingleResource`, from `@ampatspell/tiny/resources/define`, take no type parameters.

  The type parameters of the other types there have no defaults, except those of `ListResourceOptions`, `SingleResourceOptions` and `AnyResourceEditor`: it's `ResourceDefaults<Gallery>`, never `ResourceDefaults` alone.

- 4628cd4: On a narrow screen, the Save button in an editor's header shows only its icon.
- 1e0af56: Ctrl+Enter saves an editor's changes, as ⌘Enter does. Held down, it saves once, and it no longer presses a focused button too.
- dccae9d: `secret(value, label)`, from `@ampatspell/tiny/server`, gives a query a value that's logged as its label: `<token>` for `secret(token, 'token')`. Users' password hashes are logged as `<password>`.
- 95130f4: `Services`, from `@ampatspell/tiny/server`, is the type of the database, files, users, auth and events services: what `event.locals`, `createTiny()` and a job each have.
- 7bd9ac4: The button that opens a list on a narrow screen is named "Open list", not "Open sidebar", as the page's own sidebar's is.
- dcd3354: A `FilesGrid`'s sidebar can be closed on a wide screen too, which gives the files all the room, with the button in the page's header that opens it over the page on a narrow one. The browser remembers it, for all grids. The button's icon is a sidebar, filled in while it's open, and so is the preview's in the navigation.
- 2111dbe: A `textarea` field's `rows` can be `fill`: it takes up the height its form has left, 6 lines at least. A `Form` with `size="fill"`, as a `FilesGrid`'s are, now fills the page's height as well as its width, which such a field needs. Only a `textarea` takes `rows` now, as it did nothing for the others. `tiny generate galleries` makes a gallery's description that tall.

  A markdown `textarea`'s Preview is as tall as the textarea, and scrolls, where it used to grow with its text.

- ef10a42: An app's own pages, outside `/_admin`, can use tiny's UI: wrap them in `@ampatspell/tiny/tiny.svelte`, in a layout. `docs/pages.md` shows how. They can't be zoomed on a phone, as the admin can't, unless it has `isZoomDisabled={false}`.

  Public for them now: `createFields` (`fields/index.svelte`), for a form without an editor, `form/header.svelte`, `form/actions.svelte`, `input.svelte`, `checkbox.svelte`, `card.svelte`, `dropdown/basic/dropdown.svelte`, `dropdown/basic/content.svelte`, `dropdown/content/clickable.svelte`, `useFloaters` (`floating/floaters/model.svelte`), `floating/position`, `floating/tooltip.svelte`, and what's in the dashboard's header: the light and dark switch, `button/specific/theme.svelte`, the signed-in user's email and role, `page/accessories/user.svelte`, and the space between them, `page/accessories/spacer.svelte`, which can have a line, `hasLine`. `FilesGrid` works outside the admin too.

- c305ab7: A tooltip is shown over everything, such as a preview open over the page. On a touch screen, a tap shows a field's description, and all of an error that's cut off, and the next one hides it. After a button is pressed, its tooltip is shown again only once the pointer has left.
- 5b42b58: A dropdown field's `value` has the type of the data it edits, such as `AspectRatio`, not just `string`, and so does what it serializes to. Its `items` have to have values of that type.
- cb33ccb: Breaking: `icons` no longer has `tabler--dots-vertical`, `tabler--layout-sidebar-right-collapse`, `tabler--plus-filled` and `tabler--square-rounded-plus-filled`, which tiny doesn't use.
- 3485aeb: The types of what tiny's functions return are written out, with their docs: the server's services (`FilesService`, `UsersService`, `AuthService`, `EventsService`, `DatabaseService`), `TinyServer`, `Settings`, `RolesDefinition`, `ThumbnailsDefinition`, `EventsDefinition`, `RenderedEmail`, and markdown's `Markdown` and `MarkdownResult`. New are `TinyServices`, the services `createTinyServer()` makes, and `ParseOptions`, what markdown's `parse` takes.

  What an app defines in `src/tiny` is a `*Definition`, one type for what's given and what's returned: `Email` is now `EmailDefinition`, `MarkdownComponent` is `MarkdownComponentDefinition`, `MarkdownOptions` is `MarkdownDefinition`, and `ThumbnailsOptions` is `ThumbnailsDefinition`, whose `preview` is optional: `defineThumbnails()` returns it as it's given.

### Patch Changes

- Updated dependencies [d5ab7c1]
- Updated dependencies [12665f0]
- Updated dependencies [9f049ed]
- Updated dependencies [5baac3f]
- Updated dependencies [800b1fb]
- Updated dependencies [5ee884b]
- Updated dependencies [596b61a]
- Updated dependencies [155151c]
- Updated dependencies [af50c72]
- Updated dependencies [8ca0938]
- Updated dependencies [efe9a3b]
- Updated dependencies [79dc27a]
- Updated dependencies [1b99e97]
- Updated dependencies [3d94853]
- Updated dependencies [d20a25c]
- Updated dependencies [51b7fd8]
- Updated dependencies [3e02807]
- Updated dependencies [ee0e551]
- Updated dependencies [eb793f5]
- Updated dependencies [faa9d5b]
- Updated dependencies [363b45c]
- Updated dependencies [3befd85]
- Updated dependencies [be1ce41]
- Updated dependencies [80cbbc1]
- Updated dependencies [c753702]
- Updated dependencies [c36f469]
- Updated dependencies [dccae9d]
- Updated dependencies [2111dbe]
- Updated dependencies [5b42b58]
- Updated dependencies [3485aeb]
  - @ampatspell/tiny-cli@0.52.0
  - @ampatspell/tiny-vite@0.52.0
  - @ampatspell/tiny-server@0.52.0

## 0.51.0

### Minor Changes

- ae629e1: tiny's reference is split into `docs`, a file for each topic, which ship with the package: server, resources, fields, access, files, emails, markdown, the server and errors modules, events, and running the app. The README keeps what an app defines, its types, Tailwind and the exports, with a table of the docs. The guide for coding agents points to each file.
- 15da59e: The guide for coding agents groups its rules: migrations, who may call what, and hooks, each in a section of its own. tiny's README opens with what's in it, puts running the app after what an app defines, and shows `sendEmail()` before `renderEmail()` and an app's events before sending them. Its two Hooks sections are SvelteKit's hooks and the server module's, and save errors are under Why a save failed, so that the link from Emails reaches `deliverEmail`.
- 76f629a: Markdown highlights fenced code with [Shiki](https://shiki.style), by default in tiny's own theme, with the colors of [ember-cli-zuglet's website](https://ember-cli-zuglet.web.app). `highlight` in `defineMarkdown()` sets the default theme and others by name, one of Shiki's or the app's own as JSON, and `false` leaves code plain, everywhere or for a name; `backend`, the admin's, is the default unless `themes` names it. A language loads the first time a block names it, and what fails to load leaves its blocks plain. A code block has a border, in `--markdown-border-color`, so a white theme's blocks show on a white page.

  What changes for an app:

  - Fenced code is highlighted unless `highlight: false`, for the app's pages too.
  - `defineMarkdown()` takes an object: `defineMarkdown({ components: { … } })` instead of a function giving the components, with `highlight: { theme: 'github-light', themes: { docs: 'nord' } }` beside them.
  - `parse` is async: `const { tree, error } = await parse(source, { highlight: 'docs' })`. `markdown.svelte` takes `highlight`, the name of a theme.
  - `src/tiny/tiny.d.ts` registers `markdown: typeof import('./markdown').default`, for `Tiny.MarkdownHighlight`, the themes' names: run `tiny generate bootstrap` to copy it again.

- 7b004fa: Markdown has GitHub's tables: a delimiter row aligns their columns (`:--`, `:-:`, `--:`), and their cells take inline markdown and inline components. `markdown.scss` styles them with borders in `--markdown-border-color`, their corners rounded as a code block's, and a table wider than its column scrolls sideways.

### Patch Changes

- Updated dependencies [ae629e1]
- Updated dependencies [15da59e]
- Updated dependencies [76f629a]
- Updated dependencies [7b004fa]
  - @ampatspell/tiny-cli@0.51.0
  - @ampatspell/tiny-vite@0.51.0
  - @ampatspell/tiny-server@0.51.0

## 0.50.0

### Minor Changes

- d25cf26: Fix the emails resource failing with "Cannot convert undefined or null to object" in an app with an email that renders `Markdown`. `Markdown` no longer imports the admin's code.
- 5de7546: Fields: the accessories in a field's header, such as its buttons, are spaced 5px apart instead of 2px.
- 82ee826: A hook that's neither a function nor `undefined`, such as `export const onError = {}`, stops `createTiny()` with an error that names it, instead of failing once it's called. The README gives the signatures of the hooks an app exports, `onSignedUp`, `deliverEmail` and `onError`.
- cd69ccc: `sendEmail()`: without a `deliverEmail`, what it logs in dev, and its error in production, say that it may be exported but `undefined`, as `deliverWithResend()` is without `RESEND_API_KEY` or `EMAIL_FROM`, instead of only that `src/tiny/server.ts` has none.
- 6fd63f4: Errors thrown only in packages, such as in one of the backend's remote functions, are logged and given to `onError` with their stack, in dev and in production: SvelteKit trimmed it to the app's own code, which left only the message.
- 4f8c71e: The READMEs say that columns are snake_case in migrations and camelCase in queries, and that `assertUser()` lets in visitors. The guide for coding agents says that uploaded files are public by their id, what an app's own hooks have to do, and where an editor's reactivity is explained.
- d1cd1f3: `startJob()` runs work that outlives a request, such as sending an email to each subscriber, and gives it the services: shutting down aborts its signal and waits for it before closing the database, and what it throws once stopped isn't reported. tiny's README says how to use it, and that `sendEmail()` to several addresses shows them to each other. The guide for coding agents says how to add a generated table's columns, and how to read a query right after refreshing it.

### Patch Changes

- Updated dependencies [bc9d758]
- Updated dependencies [1b99d43]
- Updated dependencies [6fd63f4]
- Updated dependencies [4f8c71e]
- Updated dependencies [d1cd1f3]
  - @ampatspell/tiny-cli@0.50.0
  - @ampatspell/tiny-vite@0.50.0
  - @ampatspell/tiny-server@0.50.0

## 0.49.0

### Minor Changes

- 0b084be: Add `aspectRatioItems` to `@ampatspell/tiny/utils/aspect-ratio`: the aspect ratios as the items of a `dropdown` field, with `identifier: 'value'`. `aspectRatio` there takes a default as its second argument, for an aspect ratio that's `undefined` or not one of them: `aspectRatio(value, '3x2')`.
- 0b084be: The photos in the admin's `FilesGrid` (`grid/file.svelte`) are shown whole, never cropped to the grid's aspect ratio.
- 0b084be: Add `scrollToTop` to `@ampatspell/tiny/utils/dom`: it scrolls the page to its top, smoothly unless the user prefers reduced motion.

### Patch Changes

- Updated dependencies [37db936]
- Updated dependencies [0b084be]
  - @ampatspell/tiny-cli@0.49.0
  - @ampatspell/tiny-server@0.49.0
  - @ampatspell/tiny-vite@0.49.0

## 0.48.0

### Patch Changes

- Updated dependencies [8a8ddbf]
  - @ampatspell/tiny-cli@0.48.0
  - @ampatspell/tiny-server@0.48.0
  - @ampatspell/tiny-vite@0.48.0

## 0.47.0

### Minor Changes

- cbf343b: Add a `boolean` field, a checkbox, for an editor's fields: `isPublic: boolean('isPublic')`. Its column is an `integer`, which the app's remote functions convert, as the README's Booleans shows.
- f69bb1e: Add `checkbox.svelte`, a checkbox that looks like the inputs and buttons, with a partially checked state, and the `tabler--check` and `tabler--minus` icons.
- e246b18: Add `files.asImages`, which makes images of rows with files, each with the thumbnails it's available in: such as for the gallery of `@ampatspell/tiny-embla`.

### Patch Changes

- Updated dependencies [00b02a7]
  - @ampatspell/tiny-cli@0.47.0
  - @ampatspell/tiny-server@0.47.0
  - @ampatspell/tiny-vite@0.47.0

## 0.46.0

### Minor Changes

- 93b4459: An error about an `array` field's row shows on that row. An `error()` thrown in `handleArrayChanges()` gets the change's `index`, and an editor's `knownErrors` finds the row with the field's `itemForChange(error.body.index)`, to return one of its fields, or `{ item }` for the row as a whole, its `rejection`. `FilesGrid` shows the selected photo's, and the array's own above "Add files". For other rows, a form's `<Rejection model={item} />`, from `@ampatspell/tiny/form/content/rejection.svelte`, does.
- 77c498d: A save, an add or a delete that fails says why, in the page's header, or in "Add new", above the fields. The error was only in the console, and "Add new" stayed open without a word. It shows an `error()`'s new optional `reason`, else its `message`, such as "Email is already used", and "Something went wrong" for any other, which goes to `onError` too if it was thrown in the browser. An editor's `save` and `create` can show one beside the field it's about instead: its `knownErrors` says which, for what they call in `this.withKnownErrors()`. `this.withErrors()` does so for one call. An editor's `withBusy.create`, `save` and `destroy` no longer reject: if your app calls them, `create` resolves to `undefined` and `destroy` to `false` when they fail, and `editor.fields.rejection` says why.
- 851ec48: An `error()`'s `code` can be one of the app's own, such as `permalink-taken`: `isErrorCode()` and `hasErrorCode()` take it too. `isUniqueViolation()`, from `@ampatspell/tiny/server`, tells whether what the database threw is a unique index failing. In `@ampatspell/tiny-server`, it's a function of its own, no longer the database service's.
- 48d1def: A page's title in the admin stays on one line: one that doesn't fit is cut off, where it wrapped out of the header.
- d133ae8: Signing in or up that fails says why under the form's title, and an email that's already used beside its field. Being offline, or an error the server didn't expect, only reached the console: it shows "Something went wrong".

  `signIn()` and `signUp()`, from `@ampatspell/tiny/auth/utils.svelte`, and `useCurrentUser().signIn()` reject with the server's error, where they resolved to `false` for a wrong email or password, or a used email. If your app calls them, catch `ErrorCode.invalidCredentials` and `ErrorCode.emailTaken` instead.

### Patch Changes

- Updated dependencies [3695699]
- Updated dependencies [5a5c8fa]
- Updated dependencies [851ec48]
- Updated dependencies [851ec48]
  - @ampatspell/tiny-cli@0.46.0
  - @ampatspell/tiny-server@0.46.0
  - @ampatspell/tiny-vite@0.46.0

## 0.45.0

### Minor Changes

- 6351b6f: An item can be deleted while it has unsaved changes again: once deleted, its editor no longer counts as having any.
- 3795e6b: A field's validation error no longer squashes its label, such as with two fields in a row: an error that doesn't fit is cut off, with all of it in a tooltip. A tooltip's long text wraps instead of being cut off.
- e8a2a59: Unsaved edits are kept when someone else saves, also in "Add new". An editor whose class field read reactive state, such as `isAdmin = useCurrentUser().current?.role === 'admin'`, was made again when that changed, and lost them. Such a field now keeps the value it was made with: make it `$derived` to follow changes.

### Patch Changes

- @ampatspell/tiny-cli@0.45.0
  - @ampatspell/tiny-server@0.45.0
  - @ampatspell/tiny-vite@0.45.0

## 0.44.0

### Minor Changes

- 9bcdd5f: An item's Delete button is disabled while it has unsaved changes: save or discard them first.
- 4afdaa3: A dropdown field that may be blank can be cleared: its blank item, which did nothing, stores `''`.
- 6f12680: When someone else deletes the item you have open, with the cursor in one of its fields, the console no longer has a `derived_references_self` error.
- ea99a07: A line of markdown that starts with an HTML tag, such as `<div>…</div>`, renders an "Unknown component" error, as it does elsewhere in a text. It vanished, along with the lines after it up to a blank one.
- 81b2708: Markdown leaves out URLs that could run a script: `[x](javascript:…)` rendered as a link that did when clicked, on public pages too. A link's URL may be relative, `http:`, `https:`, `mailto:` or `tel:`, and an image's relative, `http:`, `https:` or `data:`. If your app renders markdown by people you don't trust, update. A component that takes a URL still has to check it in its `schema`.
- 07a5fe9: Users have an optional full name: `fullName` on what `getUsers()` returns and who is signed in (`null` without one), and an option of `addUser` and `updateUser`, where blank or `null` removes it. The users resource from `tiny generate users` edits it.

  Its column is added by the migration that adds `users`, which a database from before this version has run already, so it wouldn't get it, and no one could sign in. Before starting the updated app, run `alter table users add column full_name text` on `.tiny/database.sqlite`, or delete the data with `npx tiny purge`.

### Patch Changes

- Updated dependencies [41f25cc]
- Updated dependencies [07a5fe9]
  - @ampatspell/tiny-cli@0.44.0
  - @ampatspell/tiny-server@0.44.0
  - @ampatspell/tiny-vite@0.44.0

## 0.43.0

### Minor Changes

- 9edc44b: A color field's picker opens on every click, not every other one, after it's closed with Escape or a click elsewhere. Clicking the field while it's open closes it.
- 62a9669: The admin's controls have names, for screen readers and coding agents:

  - Icon buttons and the navigation's links are named as their tooltips, such as "Add new", and those without one by what they do, such as "Previous month".
  - Dropdowns, dates, colors and files are named by their field and its value, such as "Status: Draft", and a calendar's days by date.
  - Markdown's buttons, and their tooltips, name their field: "Format body", "Preview body".
  - They also say which link, option or day is the current one, and whether a dropdown, date, file or sidebar is open.

  In an app's own components, `label` names a `Button` with an icon in place of text, an `Icon`, an `Input` without a `<label>`, and a `Dropdown`, `Date`, `Color` or `File`. A `Button` that opens something takes `isExpanded`.

  `@ampatspell/tiny/fields/fields/-preview.svelte` is now `-string-preview.svelte`.

- 62a9669: The keyboard no longer reaches a disabled link button, such as the public page's for an item without one, which Enter followed to `#`.
- 51dde19: The discard popup asks "Sure you want to discard all your changes?", with the "to" it was missing.
- acf9b4a: The labels of string and number fields name their inputs, for screen readers and coding agents, and focus them when clicked: the sign-in form's email and password, and those of the admin's editors.
- 62a9669: Every control in the admin shows when the keyboard is on it, and all the same way, in `--tiny-focus-border-color`: buttons, links and inputs showed nothing, and the rest the browser's ring. A click shows no ring.
- 62a9669: The admin's popups work from the keyboard. A dropdown, a date's calendar, a file's menu and a confirmation take the focus when they open, and give it back when they close.

  - In a dropdown or a file's menu, the up and down arrow keys, Home and End move between the options.
  - In a calendar, the arrow keys move by a day or a week, Home and End to the ends of the week, and Page Up and Page Down by a month. Its days are one Tab stop, not 42.
  - A confirmation starts on Cancel.

  `takeFocus`, `moveFocus` and `onKeys`, from `@ampatspell/tiny/utils/focus`, do the same for an app's own.

- b873c80: A line of text in a markdown field's preview is as tall as the field's input, so the fields below don't move when switching between them.
- 62a9669: On a narrow screen, "Add new" of a resource with a `FilesGrid`, such as the galleries from `tiny generate galleries`, shows the new item's fields: it had only its buttons.
- bc7daf2: Tiny no longer warns of remote functions anyone can call, or of pages whose queries reject some who may see them, and `tiny check` no longer fails on that: it got ordinary code wrong too often. A remote function still has to assert who calls it, with `await assertRole('admin')`, and nothing checks that it does.

  `@public` and `@guarded` in the comments above them no longer mean anything, and can be taken out.

- c4ebcb2: The `user_sessions` table is added by the migration that adds `users`, not by one of its own.

  A database from before 0.42.0 has run that migration already, so it wouldn't get the table, and no one could sign in. Update the app to 0.42.0 first and start it once, which adds the table, or delete the data with `npx tiny purge`. One that has run 0.42.0 is fine: it only logs, as it starts, that `20261217085109_user_sessions` has run but isn't in this build.

- b4135fa: The admin's dropdowns and their options, dates, calendar days, colors and files are real buttons, as are markdown's Format and Preview and the sidebar's preview toggle: the keyboard reaches them, and Enter or Space presses them. Buttons are reset once, in `tiny.scss`.
- cc722ce: A user's new role counts right away, with the token they have: it no longer has to be renewed. An editor made an admin while at `/_admin` gets the page, where it could stay at "Your role has changed" until the page was loaded again. Tokens no longer carry the role, and those made before stay valid.

  Removed, as nothing needs them now:

  - `@ampatspell/tiny`: `ErrorCode.roleChanged`, which `assertRole` rejected with, `@ampatspell/tiny/auth` (`isRoleChanged`, `isRoleChangedBody`), `@ampatspell/tiny/auth/renewal` (`renewToken`), the `renew` command, and `isRoleChanged` of `getCurrentUser()` and `useCurrentUser()`.
  - `@ampatspell/tiny-server`: `auth.renew`, and the `role` of what `auth.verifyToken` resolves to.

- 057a46c: What a user's email and new password can be is the same wherever they're set: the forms, `signUp`, `tiny user`, and `addUser` and `updateUser`. Users there already stay as they are.

  - A new password can't start or end with whitespace. Changing a user's password, calling `signUp` directly, and `addUser` and `updateUser` took one.
  - An email has to look like one, 254 characters at most: `addUser` and `updateUser` took any text. The forms and `signUp` now take addresses they turned down, such as `o'neil@example.com` or `jānis@example.com`, which `tiny user` could add but the sign-in form refused.

  The checks are `validateEmail` and `validatePassword`, from `@ampatspell/tiny-server/users/validation`, with `maxEmailLength` and `passwordLength`: `@ampatspell/tiny-server/password-length` is gone. `EmailSchema`, from `@ampatspell/tiny/utils/schema`, is the email's for a remote function, as `PasswordSchema` is the password's: an app's `users.remote.ts`, from `tiny generate users`, can use it for `email` in `createUser` and `saveUser`.

### Patch Changes

- Updated dependencies [7289c2c]
- Updated dependencies [bc7daf2]
- Updated dependencies [c4ebcb2]
- Updated dependencies [cc722ce]
- Updated dependencies [057a46c]
- Updated dependencies [fe8cc9c]
  - @ampatspell/tiny-cli@0.43.0
  - @ampatspell/tiny-vite@0.43.0
  - @ampatspell/tiny-server@0.43.0

## 0.42.0

### Minor Changes

- f8c0d54: `assertRole()` takes more than one role, and lets in a user with any of them: `assertRole('admin', 'editor')`.
- 80cc653: A file field that takes any file says "Choose a file", not "Choose an file".
- b29166b: `sendEmail()` never delivers to an address at `example.com`: it logs the email instead.
- 4e1a4ef: `@ampatspell/tiny` has a guide for coding agents, `agents.md`: where its docs are, how to add a resource, what not to do, and how to sign in, see a change in a browser and check it. `tiny generate bootstrap` adds a section to the app's `AGENTS.md` that imports it, so updating tiny updates it, and `CLAUDE.md` imports that. Rerun it to add them to an app.
- 454cf0d: Markdown's lists keep their bullets and numbers in an app whose reset takes them off, such as Tailwind's. An app that added `list-style: revert` for that in `src/lib/markdown.scss` can remove it.
- 9939c88: A new password has to be 4 to 250 characters wherever it's set: until now only the forms and `tiny user` checked, so calling `signUp` directly, or `addUser` and `updateUser`, took any that wasn't empty. `signUp` rejects others with a 400. The limits are `passwordLength`, from `@ampatspell/tiny-server/password-length`. The sign-in form takes any password, with the new `currentPassword` validator, so those set before go on working.

  In an app with the users resource, use `PasswordSchema` from `@ampatspell/tiny/utils/schema` for `password` in `createUser` and `saveUser` (`v.optional(PasswordSchema)`), as `tiny generate` now does: without it, a password that's too short is a 500 and not a 400.

- 268f97d: The READMEs' links to each other and to the source work from npm too: they go to GitHub.
- 7e28d7a: The README and the guide for coding agents say how to use Tailwind in an app's pages.
- 7521ab3: In dev and in the build, warn of remote functions anyone can call: those that don't assert who is signed in, and of an `assertUser()`, `assertRole()` or `assertId()` that isn't awaited, in any server code, which then stops no one, and can end the server.

  Mark one that's meant for anyone with `@public` in the comment above it, such as `getMessage`, `getGalleryByPermalink` and the daily's `get…Photos`, which apps have from `tiny generate`.

- c49ab76: The build's warnings of remote functions say where each is used, on which pages or only in the admin. It also warns of those marked `@public` that only the admin uses, and of queries on pages that some they reject may see, by the app's `validate.ts`, such as an admin's query on a page open to anyone.

  Mark a query its pages only call for those it's for with `@guarded` in the comment above it.

- 9939c88: Signing in and up is harder to abuse:

  - Trying too many passwords makes the next try wait, by address, by email and by both, and so does signing up often from one address. The forms say for how long; `signIn` and `signUp` reject with a 429, `ErrorCode.tooManyAttempts`.
  - Signing out ends the session, copies of its token included, and leaves the user's others signed in. A new password ends all of them, but for a session given as `keepSession`.
  - `defineRoles([…], { signUp: false })` closes sign-up: only admins add users then, but for the app's first one, who still signs up and becomes an admin.
  - What signs up has to look like an email.

  Everyone has to sign in once more after the update, which adds a `user_sessions` table. In an app with the users resource, whoever changes their own password there is signed out too, unless its `saveUser` calls `getUsers().updateUser(id, changes, { keepSession: (await getVerifiedToken())?.sessionId })`, as `tiny generate` now does.

  Behind a proxy, set adapter-node's `ADDRESS_HEADER`, such as to `x-forwarded-for`, as the `Dockerfile` from `tiny generate docker` now does: without it, everyone's tries count as one client's.

  `createAuth()` of `@ampatspell/tiny-server` takes the database service first: `createAuth(database, users, options)`.

- b534413: Fix the type of `slug` from `@ampatspell/tiny/utils/string` in apps, which had none: `@types/slug` is installed with the package.
- 949c1b5: Uploading files takes a signed-in user with a role other than `visitor`: until now anyone could, signed in or not. An app chooses the roles with `uploads` in `src/tiny/roles.ts`, such as `defineRoles(['editor'], { uploads: ['visitor', 'editor'] })`; `admin` always may.

  An app whose visitors upload files has to name `visitor` there.

### Patch Changes

- Updated dependencies [61663ba]
- Updated dependencies [4e1a4ef]
- Updated dependencies [2a4f409]
- Updated dependencies [6b5c48e]
- Updated dependencies [4e1a4ef]
- Updated dependencies [4e1a4ef]
- Updated dependencies [5a983c7]
- Updated dependencies [83911c8]
- Updated dependencies [9939c88]
- Updated dependencies [268f97d]
- Updated dependencies [7521ab3]
- Updated dependencies [c49ab76]
- Updated dependencies [9939c88]
- Updated dependencies [949c1b5]
- Updated dependencies [27380a1]
  - @ampatspell/tiny-cli@0.42.0
  - @ampatspell/tiny-vite@0.42.0
  - @ampatspell/tiny-server@0.42.0

## 0.41.0

### Patch Changes

- Updated dependencies [58a8677]
- Updated dependencies [58a8677]
  - @ampatspell/tiny-cli@0.41.0
  - @ampatspell/tiny-server@0.41.0
  - @ampatspell/tiny-vite@0.41.0

## 0.40.0

### Minor Changes

- 12054fe: The app backs its data up to an S3-compatible bucket: in production each day, or each `BACKUP_EVERY_HOURS`, and at any time with `tiny backup`, which also runs in a production build. Setting `S3_ENDPOINT`, `S3_BUCKET`, `S3_PREFIX`, `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` in the environment turns it on. Each backup is a compressed copy of the database, and the uploaded files that aren't there yet; those older than `BACKUP_KEEP_DAYS`, 30 without it, are deleted. One that fails goes to `onError`.
- a2ef2ed: `tiny({ logging })` has an `events` scope, which logs each event the server sends to browsers: its type, who it's for and how many connections got it, not its data. `true` logs it too.
- 43966c7: `/_public/health` responds with 200 if the app can read its database, else 503, for a healthcheck such as Docker's. It reports to `onError` when it starts failing. `DatabaseService` has `check()`.
- b3b23d8: `BACKUP_KEEP_MIGRATIONS`, an environment variable, sets how many copies of the database made before migrations are kept in `.tiny/backups`, by the app and by `tiny migrate`, `rollback` and `types`: 5 without it. With one that isn't a whole number, 1 or more, the app doesn't start. `createTinyServer()` and `openDatabase()` take it as `keepBackups`.
- 24ca782: What's logged of backups and restores has a scope, `[tiny] backup`, and so does what `@ampatspell/tiny-sentry` logs, `[tiny] sentry`, as the database's and the files' lines have.
- a2ef2ed: `tiny({ logging })` has an `http` scope, which logs each request once it's responded to, in dev and in production: how long it took, its method and path, or a remote function's kind and name, and its status, a failed remote function's included. `true` logs it too. Where `http` is set, on or off, SvelteKit's own request lines are dropped in dev.
- bcbdff2: `tiny restore` replaces the app's data with a backup from S3: it downloads and checks it, and the app swaps it in as it next starts, which the command asks a production app to do right away. What it replaced is kept for a week, for `tiny restore --undo`. With `TINY_WAIT_ON_ERROR=true`, which `tiny generate docker`'s `Dockerfile` now sets, an app that can't open its database waits for that instead of exiting, so its container stays up to run the command in.
- 0174230: Shorten the intro logged as the server starts: how long it took, then `@ampatspell/tiny`'s version in place of the backend's and the server's, and where the data is.
- 43966c7: The app shuts down at once when asked to, such as on a deploy, where a browser with the events open used to hold it up for 30 seconds, or until Docker killed it: it ends its event streams, and closes the database after the last request. `createTinyServer()` resolves with `stop()` and `close()` for that, `EventsService` has `stop()`, and `FilesService`'s `thumbnails()` takes a `signal`.

### Patch Changes

- Updated dependencies [c0804c7]
- Updated dependencies [12054fe]
- Updated dependencies [43966c7]
- Updated dependencies [d824fca]
- Updated dependencies [a2ef2ed]
- Updated dependencies [6467919]
- Updated dependencies [2dd7f68]
- Updated dependencies [2dd7f68]
- Updated dependencies [43966c7]
- Updated dependencies [b3b23d8]
- Updated dependencies [24ca782]
- Updated dependencies [b8403bf]
- Updated dependencies [744156b]
- Updated dependencies [4c3aa4f]
- Updated dependencies [1159310]
- Updated dependencies [1159310]
- Updated dependencies [e911530]
- Updated dependencies [a2ef2ed]
- Updated dependencies [bcbdff2]
- Updated dependencies [bcbdff2]
- Updated dependencies [d9349e7]
- Updated dependencies [f7e211d]
- Updated dependencies [43966c7]
- Updated dependencies [24ca782]
- Updated dependencies [24ca782]
  - @ampatspell/tiny-cli@0.40.0
  - @ampatspell/tiny-server@0.40.0
  - @ampatspell/tiny-vite@0.40.0

## 0.39.0

### Patch Changes

- Updated dependencies [e42e455]
  - @ampatspell/tiny-cli@0.39.0
  - @ampatspell/tiny-server@0.39.0
  - @ampatspell/tiny-vite@0.39.0

## 0.38.0

### Minor Changes

- e17b3ba: Add `onError`, to report the errors tiny catches and carries on from, such as to Sentry, from the app's new `src/tiny/errors.ts`, which the backend loads on the server and in the browser (`virtual:tiny/errors`). Each error is logged first, as before, then given to it:

  - on the server, `handleError`'s unknown errors and remote functions' invalid arguments, an `onSignedUp` that threw, a test email that couldn't be sent, and the server's own, such as a thumbnail that couldn't be made: `createTinyServer()`, `createFiles()` and `createUsers()` take an `onError`;
  - in the browser, a page's unknown errors, from `handleError` in the new `@ampatspell/tiny/client`, and the events' own. The plugin gives an app without `src/hooks.client.ts` one that exports that `handleError`.

  The app's own code reports the errors it catches with `captureError()`, from `@ampatspell/tiny/server` on the server and `@ampatspell/tiny/client` in the browser, as the `message` template now does.

- ed8aa98: `defineThumbnails()` takes one object, `{ types, preview }`: the thumbnails by variant name as `types`, in place of its first argument, and `preview` beside them, in place of its second. `tiny generate bootstrap`'s `thumbnails.ts` uses it.

### Patch Changes

- Updated dependencies [e17b3ba]
- Updated dependencies [ed8aa98]
  - @ampatspell/tiny-cli@0.38.0
  - @ampatspell/tiny-server@0.38.0
  - @ampatspell/tiny-vite@0.38.0

## 0.37.0

### Minor Changes

- f8f74bc: Move Resend into its own package, `@ampatspell/tiny-resend`: `deliverWithResend()` is imported from it, not from `@ampatspell/tiny/server/resend`, and is `undefined` without an `apiKey` or a `from`, leaving `sendEmail()` to log in dev. `tiny generate bootstrap` installs it.

### Patch Changes

- Updated dependencies [f8f74bc]
  - @ampatspell/tiny-cli@0.37.0
  - @ampatspell/tiny-server@0.37.0
  - @ampatspell/tiny-vite@0.37.0

## 0.36.0

### Minor Changes

- cea167d: The admin's dashboard renders the app's `src/tiny/dashboard.svelte`, when it has one, in place of its placeholder.

  `tiny generate message` adds one, `src/tiny/dashboard.svelte`, that shows the message.

### Patch Changes

- Updated dependencies [cea167d]
  - @ampatspell/tiny-vite@0.36.0
  - @ampatspell/tiny-cli@0.36.0
  - @ampatspell/tiny-server@0.36.0

## 0.35.0

### Minor Changes

- 7f6bd6f: Markdown in the admin renders in `.tiny-markdown`, not `.markdown`, so an app's `.markdown` styles, loaded by its root
  layout, don't reach the admin's previews.
- 0ecc2dd: `dist` ships declaration maps (`.d.ts.map`) pointing to the package's `src/lib`, so an editor's go-to-definition on an
  import from `@ampatspell/tiny` opens its source, `.ts` or `.svelte`, instead of a `.d.ts`.
- 9e035d9: `useEvents().emit()` sends an event to this browser's tabs only, the one that emits included, over the broadcast
  channel rather than the server: such as from `/_admin` to the app's pages open beside it. `useEvent()` listeners get it
  as they would one the server sent.
- acb23a1: Markdown with components: `markdown/markdown.svelte` renders markdown in which a tag such as `<Goose name="Zeeba" />`
  renders a component the app defines in `src/tiny/markdown.ts` (`defineMarkdown()` from
  `@ampatspell/tiny/markdown/define`), its attributes checked by a valibot schema. Besides CommonMark, it has `~~strikethrough~~`. Its parser loads on first use, in a
  chunk of its own; `loadMarkdown()` from `@ampatspell/tiny/markdown/parse` parses on the server, for `tree.svelte`. `formatMarkdown()` from
  `@ampatspell/tiny/markdown/format` formats markdown with Prettier, loaded on first use.
- 1b8c476: Markdown renders in a `.markdown` element. The admin's previews style it with `@ampatspell/tiny/markdown/markdown.scss`,
  under `.tiny-backend`, so the app's pages get none of it; an app's own styles can `@use` it and change what they want
  after it.
- 411b38f: The preview shows a resource's public page from its editors that have none of their own, such as a daily photo's, and
  stops listening to a page in it once it loads another or closes.
- 5a340d5: `deliverWithResend({ apiKey, from })` from `@ampatspell/tiny/server/resend` delivers emails with Resend, logging them in
  dev without a key: `src/tiny/server.ts` exports it as `deliverEmail`. The backend depends on `resend`, so
  `tiny generate bootstrap` no longer installs it in the app.
- de0e8d7: A `ResourceEditor` or `ResourceList` subclass's `effect` runs in an `$effect` for as long as the editor or list lives,
  such as to listen for an event; what it returns cleans up.
- 1a47ef0: A list resource's sidebar is a `ResourceList` subclass, from `@ampatspell/tiny/resources/list.svelte`, given as its
  `list.model`; a resource's editor is now its `edit.model`, not `edit.editor`. The list holds the resource's `items` and
  says how each row shows its item, by a `label` function or a row `component` given `{ list, item }`, in place of
  `list.item`'s `{ fn }` and `{ component }`. A list's `defaults`, a new item's data, replace `edit.defaults`, its
  `frontend` the resource's `frontend` option, and its `add` the editor's `add`. `ResourceList<I, D>` takes `D`, what
  the resource's editor edits, for its `defaults`. `ResourceListItemProps<I, L>` is exported from `list.svelte` now.
  `tiny generate list`, `daily`, `galleries` and `users` add a list class, such as `GalleriesList`.
- 14433b9: Server-pushed events over SSE. The server's `events` sends to a user (`send`), a role (`sendToRole`) or everyone
  (`broadcast`); the backend serves them at `/_public/events`, as `getEvents()` from `@ampatspell/tiny/server`, and
  `useEvent()` from `@ampatspell/tiny/events/events.svelte` listens. One tab per browser connects and passes events on to
  the others. A user changed or deleted gets `user-did-change` and refreshes who is signed in; an editor's save
  broadcasts `did-save`, so other devices refresh too; admins get `user-did-sign-up`, for the app to listen for: the `users`
  template refreshes its list on it. The app's `src/tiny/events.ts`
  (`defineEvents()`, copied by `tiny generate bootstrap`, and registered in `tiny.d.ts`) types its events and says
  whether visitors who aren't signed in connect too. `createId()` from `@ampatspell/tiny-server/id` no longer imports
  `node:crypto`, so the browser can load it too.
  `@ampatspell/tiny/broadcast.svelte` moves to `@ampatspell/tiny/events/broadcast.svelte`.
- cb0f699: A `string` field, a line of `text` or a `textarea`, takes a `format`: `plain`, the default, or `markdown`, whose editor
  has Format and Preview buttons, the preview rendered with the app's markdown components. A `password` takes none.

### Patch Changes

- Updated dependencies [9d6edc6]
- Updated dependencies [b8d28de]
- Updated dependencies [741b0cd]
- Updated dependencies [acb23a1]
- Updated dependencies [5a340d5]
- Updated dependencies [1a47ef0]
- Updated dependencies [14433b9]
- Updated dependencies [7b84ccb]
  - @ampatspell/tiny-cli@0.35.0
  - @ampatspell/tiny-vite@0.35.0
  - @ampatspell/tiny-server@0.35.0

## 0.34.0

### Minor Changes

- 2fd3661: An editor's `accessories` is an array of components, rendered in order before Save: `readonly accessories = [SendTest]`.
- 35227a0: The emails screen's send-test button is disabled while a test is sending, and reads "Send a test email to …".

### Patch Changes

- @ampatspell/tiny-cli@0.34.0
  - @ampatspell/tiny-server@0.34.0
  - @ampatspell/tiny-vite@0.34.0

## 0.33.0

### Minor Changes

- fb1ef10: `fonts.svelte` builds the Google Fonts URL itself, without `google-fonts-helper`, whose `node:fs` import made app builds
  warn about modules externalized for the browser. Its `fonts` prop is now `Fonts`, exported from the component: each
  family maps axis tags to the values to load (`{ wght: [400, 700] }`, or `{}` for the default), plus an optional `display`.
- 34640ff: `onSignedUp` exported from an app's `src/tiny/server.ts` is called once a user has signed up themselves, with
  `{ user, event }`: typed `OnSignedUp`, from `@ampatspell/tiny/server`. Signing up waits for it, and if it throws, logs
  the error and signs the user up anyway. `tiny generate bootstrap`'s `server.ts` tells how to export it.
- 8a91442: `sendEmail({ name, props, to })` from `@ampatspell/tiny/server` renders one of the app's emails, its props typed, and
  delivers it with `deliverEmail`, exported from the app's `src/tiny/server.ts` and typed `DeliverEmail`. Without one,
  it logs the email in dev, and rejects in production. `tiny generate bootstrap` installs `resend`, and its `server.ts`
  delivers with Resend, from `EMAIL_FROM` with `RESEND_API_KEY`, which its `src/env.ts` declares, logging each email in
  dev until those are set; its `onSignedUp` sends the welcome email.
- 4336337: The emails resource's screen has a button that sends the email, with its sample props, to the signed-in admin, through
  `sendEmail()`, and says where it went or why it didn't. An editor's `accessories`, a component given `{ editor }`, adds
  buttons to its screen's header, and `confirm()` takes `cancel: false`, for a message with only its confirm button.
- 6f340e2: An app's `src/tiny/server.ts` is a plain module for what its server code shares: `server` from
  `@ampatspell/tiny/server` is all its exports, typed as `Tiny.Server` once `tiny.d.ts` registers it. The Vite plugin
  serves it as `virtual:tiny/server`, and fails the load when the browser's code imports either. `tiny generate bootstrap`
  adds one, which imports `$app/server` so that it throws on the client, and its `tiny.d.ts` registers it: rerun it to
  update an app.

### Patch Changes

- Updated dependencies [3732ce6]
- Updated dependencies [fb1ef10]
- Updated dependencies [34640ff]
- Updated dependencies [8a91442]
- Updated dependencies [6f340e2]
  - @ampatspell/tiny-cli@0.33.0
  - @ampatspell/tiny-vite@0.33.0
  - @ampatspell/tiny-server@0.33.0

## 0.32.0

### Minor Changes

- 1a978af: An emails resource: `emails()` from `@ampatspell/tiny/resources/defined/emails/emails`, added to the app's
  `defineResources` (`emails: emails()`), lists the app's emails in the admin, each rendered with its `sample`. It takes a
  resource's options. In dev, an edit to an email or
  to `src/tiny/emails.ts` refreshes the browser's queries: tiny's Vite plugin sends `tiny:emails`, as the emails are only
  loaded on the server.
- 4d5c0de: Emails from Svelte components: `renderEmail(component, props)` from `@ampatspell/tiny/server` renders one to its subject
  (its `<title>`), its HTML with the CSS inlined and its custom properties resolved, and its plain text; `emails` has the
  app's, by name, from `defineEmails()` in `src/tiny/emails.ts`: each its component and `sample`, demo props checked
  against its own, typed once registered (`Tiny.Emails`). Tiny's Vite plugin compiles the components in `src/tiny/emails`
  with `css="injected"`, for their styles to be inlined. `tiny generate bootstrap` adds `vitePreprocess()` to the Vite
  config, which compiles their SCSS, and adds `src/tiny/emails.ts`, a welcome email and their layout, which declares the
  emails' colors and fonts.
- 962e5b2: `tiny generate` adds everything `tiny scaffolds` did, and `tiny scaffolds` is gone: `tiny generate bootstrap`,
  `docker`, `message`, `galleries`, `users` and `emails`, beside `migration`, `email`, `single`, `list` and `daily`. One
  that takes a name asks for it if it isn't given; the others ask nothing but before overwriting a file.

  Its templates ship with the CLI, in `cli/templates`, in place of the playground's files loaded from GitHub: it works
  offline, and adds what its version knows. The app's files are parsed with `@sveltejs/sv-utils` (in place of ts-morph)
  and edited as text where it says, so they keep their formatting. The playground's `src/scaffold.json` and
  `src/generate.json` are gone, with its `single` and `list` resources and
  `templates`: a CLI from before this release can't scaffold or generate from GitHub any more.

- b81eb97: `defineResources` and `defineEmails` take a callback that returns an object of resources or emails, each named by its
  key, in place of builders handed to it and an array. `list` and `single` are imported from
  `@ampatspell/tiny/resources/define`, `email` from `@ampatspell/tiny/emails`, and take no name:

  - `defineResources(({ list }) => [list('galleries', { … })])` becomes `defineResources(() => ({ galleries: list({ … }) }))`;
  - `defineEmails(({ email }) => [email('welcome', { … })])` becomes `defineEmails(() => ({ welcome: email({ … }) }))`.

  `tiny generate` adds its entries to the object, importing `list`, `single` or `email` beside
  `defineResources` or `defineEmails`.

### Patch Changes

- Updated dependencies [1a978af]
- Updated dependencies [5d8d36e]
- Updated dependencies [4d5c0de]
- Updated dependencies [e3d7b45]
- Updated dependencies [962e5b2]
- Updated dependencies [b81eb97]
  - @ampatspell/tiny-vite@0.32.0
  - @ampatspell/tiny-cli@0.32.0
  - @ampatspell/tiny-server@0.32.0

## 0.31.0

### Minor Changes

- ea1cb8b: `files.attach(rows, 'fileId', variants)` gives each file only `variants` (`Tiny.Thumbnail`s), so a page needn't give out originals or large thumbnails.
- 1f63409: Add the `tabler--code` icon
- e4b701a: `createClock()` in `@ampatspell/tiny/utils/time`: a clock that reruns what reads it every second, or every `interval`
  milliseconds, from the next whole second on
- d5b835c: `getCurrentUser` is a plain query, not a live one: a user changed or deleted elsewhere shows once it is refreshed or the page is loaded again
- cf42226: A resource's `isHidden: true` leaves it out of the sidebar; its screens still open by URL. `resources/registry` exports
  `visibleResources`, the resources the sidebar shows.
- e07d308: Lazy thumbnails: a thumbnail with `lazy: true` and a `plan` is made when it's first read instead of when an image is
  saved. Its variant has its planned content type and dimensions from the start, and a `size` of `null` until it's made.
  `inside()` plans what it makes, and `lazy(inside(2048, 2048))` makes it lazy. `file_variants.size` is now nullable.
- 7ceed05: A resource editor's optional `add`, an `Action` whose `action` adds a new item and returns its id, adds it at once from
  the "Add new" button, without the floater, and opens its screen; the button follows its `isDisabled` and `isHidden`
- cc6b630: Split `virtual:tiny/server` into `virtual:tiny/migrations` and `virtual:tiny/logging`, with the server's thumbnails in
  `virtual:tiny/thumbnails`; release the CLI and the Vite plugin together

### Patch Changes

- Updated dependencies [ea1cb8b]
- Updated dependencies [0b393f7]
- Updated dependencies [fd4bbf9]
- Updated dependencies [5ea3f52]
- Updated dependencies [e07d308]
- Updated dependencies [ebfc702]
- Updated dependencies [cc6b630]
  - @ampatspell/tiny-server@0.31.0
  - @ampatspell/tiny-cli@0.31.0
  - @ampatspell/tiny-vite@0.31.0

## 0.30.0

### Patch Changes

- Updated dependencies [81ebeb1]
- Updated dependencies [11562f5]
  - @ampatspell/tiny-cli@0.30.0
  - @ampatspell/tiny-server@0.30.0
  - @ampatspell/tiny-vite@0.30.0

## 0.29.0

### Minor Changes

- 6fc9b20: `useCurrentUser()`, from `@ampatspell/tiny/auth/utils.svelte`, gives a component inside the guard the signed-in user
  (`current`), and `signIn` and `signOut` that keep its busy context busy (`isBusy`). `hello.svelte` sets it, with
  `setCurrentUser()`, and the guard reads the user from it: `Guard`'s options no longer take `current`. `guard.svelte` no
  longer takes a `validate` prop: it reads the app's `src/tiny/validate.ts` itself, or the backend's default.
- ec72181: The backend's navigation has a Dashboard item, after Public, that opens `/_admin`. Its icon is exported from
  `@ampatspell/tiny/icons/tabler--layout-dashboard.svelte`.
- 6fc9b20: The admin's Dashboard is a page, with the signed-in user's email and role at its header's top right, beside a power
  button that signs out. The button is exported from `@ampatspell/tiny/auth/button/sign-out.svelte`, its icon from
  `@ampatspell/tiny/icons/tabler--power.svelte`.
- 96eda8f: A list resource's `list.component` is now `list.item`, either `{ component }` or `{ fn }`: `fn` takes the item and
  returns the `label` and optional `description` its sidebar row shows, with no component of its own. An app that sets
  `list: { component: Item }` now sets `list: { item: { component: Item } }`.

### Patch Changes

- Updated dependencies [84e32f3]
- Updated dependencies [84e32f3]
- Updated dependencies [d2691f8]
- Updated dependencies [d2691f8]
- Updated dependencies [615c235]
- Updated dependencies [26bc762]
  - @ampatspell/tiny-cli@0.29.0
  - @ampatspell/tiny-server@0.29.0
  - @ampatspell/tiny-vite@0.29.0

## 0.28.0

### Minor Changes

- df7c00f: A small form widens to the full width on a narrow screen by following `compact` from `@ampatspell/tiny/media-queries`,
  not a CSS `@media` query of its own. Rendered on the server, it shows its narrow width until the page hydrates.
- 515f202: `compact`, the narrow-screen `MediaQuery` below which a split view's sidebar opens from a kebab button, is exported from
  `@ampatspell/tiny/media-queries`.
- f7dac83: `@ampatspell/tiny/sidebar/model.svelte` is now `@ampatspell/tiny/sidebar/context.svelte`, and its sidebars' context is
  made with Svelte's `createContext`. `useSidebars()` throws outside the backend instead of returning `undefined`.

### Patch Changes

- @ampatspell/tiny-cli@0.28.0
  - @ampatspell/tiny-server@0.28.0
  - @ampatspell/tiny-vite@0.28.0

## 0.27.0

### Minor Changes

- 63fef60: The backend's preview stops widening where the backend beside it would have too little room, and a window too narrow
  for it closes it: widening the window again doesn't reopen it.
- 9f7fb4d: The server's services take their types from what creates them: `UsersService`, `AuthService`, `DatabaseService` and
  `FilesService` are `ReturnType` of `createUsers()`, `createAuth()`, `createDatabase()` and `createFiles()`, and
  `TinyServer` of `createTinyServer()`, as are the backend's `ThumbnailsDefinition` and `RolesDefinition`. Interfaces
  that aren't merged into are types. A migration `tiny migration` adds is an arrow, `export const up = async (db) => {}`.

### Patch Changes

- Updated dependencies [9f7fb4d]
  - @ampatspell/tiny-server@0.27.0
  - @ampatspell/tiny-cli@0.27.0
  - @ampatspell/tiny-vite@0.27.0

## 0.26.0

### Minor Changes

- 741f4ca: The preview follows the backend to the public page of what it shows (an editor's or a resource's `frontend`), opens
  there, and can be told to stop following from its header.
- 95d2fac: The backend's preview has a header with back, forward and reload buttons, and an address bar that follows the site's
  URL and goes to one typed in on the same origin.

### Patch Changes

- @ampatspell/tiny-cli@0.26.0
  - @ampatspell/tiny-server@0.26.0
  - @ampatspell/tiny-vite@0.26.0

## 0.25.0

### Patch Changes

- Updated dependencies [2cce479]
  - @ampatspell/tiny-cli@0.25.0
  - @ampatspell/tiny-server@0.25.0
  - @ampatspell/tiny-vite@0.25.0

## 0.24.3

### Patch Changes

- Updated dependencies [cc85908]
  - @ampatspell/tiny-vite@0.24.3
  - @ampatspell/tiny-cli@0.24.3
  - @ampatspell/tiny-server@0.24.3

## 0.24.2

### Patch Changes

- Updated dependencies [3105096]
  - @ampatspell/tiny-cli@0.24.2
  - @ampatspell/tiny-server@0.24.2
  - @ampatspell/tiny-vite@0.24.2

## 0.24.1

### Patch Changes

- Updated dependencies [4918846]
  - @ampatspell/tiny-vite@0.24.1
  - @ampatspell/tiny-cli@0.24.1
  - @ampatspell/tiny-server@0.24.1

## 0.24.0

### Patch Changes

- Updated dependencies [ab1a8de]
  - @ampatspell/tiny-cli@0.24.0
  - @ampatspell/tiny-server@0.24.0
  - @ampatspell/tiny-vite@0.24.0

## 0.23.0

### Minor Changes

- 2fb9c05: Complete rewrite

### Patch Changes

- Updated dependencies [2fb9c05]
  - @ampatspell/tiny-cli@0.23.0
  - @ampatspell/tiny-server@0.23.0
  - @ampatspell/tiny-vite@0.23.0
