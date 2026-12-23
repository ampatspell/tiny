# Theming the backend with VS Code themes

A plan, as of 2026-12-22, for coloring the backend, the admin and its markdown with a light and a dark VS Code theme,
Shiki's bundled ones or an app's own. Once it's built, delete this file: what was decided goes in `decisions.md`, what's
left in `open.md`.

It goes with markdown's highlighted code, built apart from it
([markdown.md](../backend/docs/markdown.md#highlighted-code)): the highlighter takes a default theme and others by
name, in `defineMarkdown()`'s `highlight`, and the admin's code is in the one named `backend`. See Code colors below.

## Why VS Code themes

- A VS Code theme has two parts: `tokenColors`, which Shiki highlights code with, and `colors`, the editor's own
  interface: `editor.background`, `button.background`, `focusBorder`, `input.background`, `errorForeground`, ….
- Shiki's 66 bundled themes keep both (`@shikijs/themes` 4.7.0: `github-light`, `github-dark`, `one-dark-pro`,
  `min-light` and `nord` checked). So does a theme exported from VS Code, or taken from an extension.
- An app picks a familiar look by name, in pairs that are made to match (`github-light` and `github-dark`), and with the
  same theme as `highlight.themes.backend`, code in the admin's markdown matches the admin around it.

## How the backend is colored now

- `backend/src/lib/_tokens.scss` has the tokens, light only, which `tiny.scss` sets on `.tiny-backend`, and
  `tokens.scss` on `:root`, for an app's pages: `--tiny-color`, `--tiny-faded-color-1`, `--tiny-white-color`,
  `--tiny-border-color-1` and `-2`, `--tiny-focus-border-color`, `--tiny-selected-background-color-1` and `-2`,
  `--tiny-accent-color-1` and `-2`, `--tiny-critical-color`.
- Floating elements (dropdowns, tooltips, confirmations) render inside `.tiny-backend`, in `tiny.svelte`, so the tokens
  reach them.
- Markdown's own variables are in `markdown/_styles.scss`: `--markdown-faded-color`, `--markdown-border-color`,
  `--markdown-code-background`.
- Some colors are written into components, not tokens:
  - `backend/navigation/navigation.svelte`: `#333` background, `#fff` text; `backend/navigation/item.svelte`: `#222`
    and `#111` for hover and active, and a white focus border.
  - `floating/tooltip.svelte`: `#333` and `#fff`, and a shadow.
  - `screen.svelte`, `preview/frame.svelte`: `#eee` borders. `screen.svelte`, `card.svelte`, `floating/tooltip.svelte`:
    the same three-layer shadow, dark on a light page.
  - `file/overlay.svelte`: `rgba(255, 255, 255, 0.7)`. `resources/defined/emails/page.svelte`: `#fff`.
  - `markdown/_error.svelte`: `#d92d20` as `--tiny-critical-color`'s fallback, which can stay.
- `--tiny-white-color` means two things: the page's and a card's background (`tiny.scss`, `card.svelte`,
  `split-view.svelte`, `checkbox.svelte`), and text on a filled color (`button/button.svelte`, `grid/cell.svelte`,
  `checkbox.svelte`, the calendar's days and pills). In a dark theme those are different colors.

## The design

### Step one: tokens only, no themes

Worth doing on its own, and nothing looks different after it:

- Split `--tiny-white-color` into `--tiny-background-color` (the page, cards, inputs) and `--tiny-on-accent-color` (text
  on a filled color). Keep `--tiny-white-color` as an alias of the first for a release, as apps may use it.
- New tokens for what's written into components: `--tiny-navigation-background-color`, `--tiny-navigation-color`,
  `--tiny-navigation-hover-background-color`, `--tiny-navigation-active-background-color`,
  `--tiny-tooltip-background-color`, `--tiny-tooltip-color`, `--tiny-overlay-color`, `--tiny-shadow` (the three-layer
  one, a single token used three times).
- The `#eee` borders become `--tiny-border-color-1`.
- Each new token's value in `_tokens.scss` is the color the component has now.

### Step two: themes fill the tokens

The app names its themes in the Vite plugin's options:

```ts
// vite.config.ts
tiny({ theme: { light: 'github-light', dark: 'github-dark' } });
```

- A name is a theme of Shiki's (`BundledTheme`). A path, relative to the app's root, is a theme of the app's own: VS
  Code's JSON, its comments allowed. A `.tmTheme` (a plist) isn't read: convert it to JSON once.
- `light`, `dark`, or both. With both, the backend follows the system's setting. With one, the backend is only that.
  Without `theme`, the tokens keep tiny's own colors, light only, as now.
- In the options, not in `src/tiny`: the plugin reads the themes when it builds, and it doesn't run the app's
  `src/tiny` files, which are imported with `import.meta.glob` where they're used.

The plugin reads each theme, takes the colors the tokens map to, and makes `virtual:tiny/theme.css`, imported by
`tiny.svelte` after `tiny.scss`:

```css
.tiny-backend {
  color-scheme: light dark;
  --tiny-color: light-dark(#24292e, #e1e4e8);
  --tiny-background-color: light-dark(#fff, #24292e);
  /* … */
}
```

- `light-dark()` picks by `color-scheme`, so no `@media`, and native controls and scrollbars follow the same setting.
  Highlighted code will too, once the highlighter takes a pair (`defaultColor: 'light-dark()'`).
- Only the colors reach the browser, a few hundred bytes. The theme files, 8 to 40 KB each, and Shiki don't.
- `@shikijs/themes` becomes a dependency of `@ampatspell/tiny-vite`, used only while building.
- Without `theme`, `virtual:tiny/theme.css` is empty.

### The mapping

A token takes the first key the theme has. If it has none, the token keeps tiny's color: VS Code's keys are all
optional, and `min-light`, for one, has no `errorForeground` or `descriptionForeground`.

| Token                                       | VS Code keys, in order                               |
| ------------------------------------------- | ---------------------------------------------------- |
| `--tiny-background-color`                   | `editor.background`                                  |
| `--tiny-color`                              | `editor.foreground`, `foreground`                    |
| `--tiny-faded-color-1`                      | `descriptionForeground`, `disabledForeground`        |
| `--tiny-border-color-1`                     | `panel.border`, `input.border`, `editorGroup.border` |
| `--tiny-border-color-2`                     | `editorGroup.border`, `panel.border`                 |
| `--tiny-focus-border-color`                 | `focusBorder`                                        |
| `--tiny-selected-background-color-1`        | `list.hoverBackground`                               |
| `--tiny-selected-background-color-2`        | `list.activeSelectionBackground`                     |
| `--tiny-accent-color-1`                     | `badge.background`                                   |
| `--tiny-accent-color-2`                     | `button.background`                                  |
| `--tiny-on-accent-color`                    | `button.foreground`                                  |
| `--tiny-critical-color`                     | `errorForeground`, `editorError.foreground`          |
| `--tiny-navigation-background-color`        | `activityBar.background`, `sideBar.background`       |
| `--tiny-navigation-color`                   | `activityBar.foreground`, `sideBarTitle.foreground`  |
| `--tiny-navigation-hover-background-color`  | `list.hoverBackground`                               |
| `--tiny-navigation-active-background-color` | `list.activeSelectionBackground`                     |
| `--tiny-tooltip-background-color`           | `editorHoverWidget.background`                       |
| `--tiny-tooltip-color`                      | `editorHoverWidget.foreground`, `editor.foreground`  |
| `--tiny-shadow`                             | `widget.shadow`, as the color of tiny's three layers |
| `--markdown-faded-color`                    | `descriptionForeground`                              |
| `--markdown-border-color`                   | `panel.border`                                       |
| `--markdown-code-background`                | `textCodeBlock.background`, `editor.background`      |

The table is a start: check it against a few themes in the playground, the bundled `github-*`, `one-dark-pro`, `nord`
and `min-light`, and against one with an unusual palette.

### Code colors

The plugin's `theme` doesn't color code. Markdown highlights it with a default theme, or one by name, in
`defineMarkdown()`:

```ts
// src/tiny/markdown.ts
export default defineMarkdown({
  components: { … },
  highlight: {
    theme: 'nord',
    themes: { backend: 'github-light' },
  },
});
```

- The admin's Preview highlights with `backend`, which is the default theme unless `themes` has it: for its code to
  match the admin, an app names the same theme there as in the plugin's `theme`.
- The highlighter takes one theme a name for now, so code in the admin doesn't follow `color-scheme` as the rest does:
  with the plugin's `theme: { light, dark }`, code stays in `backend`'s one theme. Once the highlighter takes a pair,
  `backend` names the same pair.
- A highlighted block takes its theme's background. `--markdown-code-background`, from the plugin's `theme`, colors
  inline code, and blocks left plain with `false`.
- The two read themes apart: the plugin reads `theme`'s files while it builds; the highlighter loads its theme in the
  page, by Shiki's name or an import. They share no code.

## Changes, by file

Step one:

- `backend/src/lib/_tokens.scss`: the new tokens, `--tiny-white-color` kept as an alias.
- The components listed under "How the backend is colored now": their colors as tokens.
- `backend/src/lib/markdown/_styles.scss`: unchanged, its variables are filled in step two.
- `backend/docs`: the tokens, as an app can set them on `.tiny-backend` itself. Check which doc covers styling.
- A changeset, `minor`.

Step two:

- `vite/src/options.ts`: `theme`, documented.
- `vite/src/modules/theme.ts`: `virtual:tiny/theme.css`. Its declaration beside the other modules'.
- `vite/src/theme.ts`: reading a theme, by name or path, and the mapping.
- `vite/package.json`: `@shikijs/themes`.
- `backend/src/lib/tiny.svelte`: imports `virtual:tiny/theme.css`.
- `vite/README.md` and `backend/docs`: `theme`. `backend/agents.md`: a line, as it changes how an app is set up.
- The plugin's watcher: a theme file of the app's own reloads the CSS when it changes.
- `playground/vite.config.ts`: a pair of themes.
- A changeset, `minor`.

## Open questions

- **The accent.** tiny's is red-pink, for a grid's selection and the calendar's pills. `button.background` is green in
  `github-light` and grey in `one-dark-pro`. Try `badge.background`, `focusBorder` or `textLink.foreground` too, and see
  which reads as a selection.
- **Contrast.** A theme's `list.hoverBackground` can be too faint on tiny's larger surfaces, or a selected grid cell's
  text unreadable. Check in the playground; if one key is often wrong, prefer another or mix it, with `color-mix()`.
- **`light-dark()` with relative colors.** `calendar/month/grid/content.svelte` uses
  `rgb(from var(--tiny-selected-background-color-1) r g b / 1.5%)`. Check it in Safari, Chrome and Firefox once the
  variable is a `light-dark()`; if one gets it wrong, use `color-mix(in srgb, … 1.5%, transparent)` or a token of its
  own.
- **The app's own pages.** They aren't in `.tiny-backend`, so the theme doesn't reach them. An app could want the same
  colors on its `.markdown`: maybe export the tokens as a second selector, or leave it to the app.
- **`backend`'s code from the plugin's `theme`.** Without `highlight.themes.backend`, code in the admin could take the
  plugin's themes before `highlight.theme`, so it matches the admin without naming them twice.
  That ties the two plans together again: decide once the highlighter takes a pair.
- **A switch in the admin.** Light, dark, or the system's, kept in `localStorage` and set as `color-scheme` on
  `.tiny-backend`. Not now.
- **tiny's own dark colors.** Without `theme`, the backend is light only. tiny could have a dark set of its own, in
  `tiny.scss`, so dark mode needs no theme. Decide once a theme has been tried.
- **The emails page.** `resources/defined/emails/page.svelte` previews an email, whose own background is white
  whatever the admin's. It may have to stay `#fff`.

## Checking it

No tests: `npm run flc`, then in the playground:

- After step one: nothing looks different, the admin's pages compared before and after.
- After step two: each bundled pair above, with the system light and dark: text, borders, focus, the navigation,
  dropdowns, tooltips, confirmations, grids, the calendar, forms and a markdown field's Preview, with inline code and a
  fenced block left plain. With `highlight.themes.backend` naming the plugin's light theme, code in the Preview matches
  the admin in light.
- A theme of the playground's own, as JSON with comments: it loads, and a change to it shows without a restart.
- Without `theme`: the admin as now, and `virtual:tiny/theme.css` empty.
- `npm run build -w playground`: the CSS holds only the colors, and `theme` puts no theme file in the browser's chunks.
