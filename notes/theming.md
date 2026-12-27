# Theming the backend with VS Code themes

A plan, as of 2026-12-27, for coloring the backend, the admin and its markdown: a light and a dark set of colors, a
switch between them, and VS Code themes, Shiki's bundled ones or an app's own, to take the colors from. Only colors, not
the font or sizes. Once it's built, delete this file: what was decided goes in `decisions.md`, what's left in `open.md`.

| Step                                               | State          |
| -------------------------------------------------- | -------------- |
| 1. Every color is a token                          | Built          |
| 2. tiny's own dark colors, and the switch          | Next           |
| 3. The Vite plugin's `theme`                       | After step two |
| 4. Highlighted code in the admin follows the theme | After three    |

## Decided

On 2026-12-27:

- The app's developer picks the theme, in the Vite plugin's options. Who uses the admin only switches between light and
  dark. A picker in the admin could be added, as a theme is only a few colors, but code would have to load the one
  picked too.
- The navigation follows the theme, so it's light in many light themes. tiny's own stays dark.
- Only a few colors are taken from a theme, and the rest derived from them, instead of a VS Code key for each token. See
  [Why the tokens are derived](#why-the-tokens-are-derived).
- tiny has dark colors of its own, so the switch works in an app without a `theme`.
- The switch is built with the dark colors, not later.

## Why VS Code themes

- A VS Code theme has two parts: `tokenColors`, which Shiki highlights code with, and `colors`, the editor's own
  interface: `editor.background`, `button.background`, `errorForeground`, ….
- Shiki's 65 bundled themes (`@shikijs/themes` 4.8.2) keep both. So does a theme exported from VS Code, or taken from an
  extension.
- An app picks a familiar look by name, in pairs that are made to match (`github-light` and `github-dark`), and code in
  the admin's markdown can take the same theme as the admin around it.

## Step one: every color is a token

Built. The tokens are in `backend/src/lib/_tokens.scss`, which `tiny.scss` sets on `.tiny-backend`, and `tokens.scss` on
`:root`, for an app's pages. Floating elements render inside `.tiny-backend`, so the tokens reach them.

- `--tiny-white-color` was both the page's background and the text's color on a filled one. It's now
  `--tiny-background-color` and `--tiny-on-accent-color`.
- The text on what's filled with `--tiny-color` (a regular button, a checkbox's mark, a calendar's selected day) is
  `--tiny-background-color`, not `--tiny-on-accent-color`: in a dark theme that fill is light.
- No token is numbered: `--tiny-border-color-1` and `-2`, for one, are `--tiny-border-color` and
  `--tiny-faded-border-color`.
- `screen.svelte`'s and `preview/frame.svelte`'s `#eee` borders are `--tiny-faded-border-color`, `#f0f0f0` on white. All
  else has the color it had.
- Left as they are: the emails page's `#fff`, as an email's own background is white whatever the admin's, and
  `markdown/_error.svelte`'s fallback for `--tiny-critical-color`.

## Step two: tiny's dark colors, and the switch

### The tokens

Seven are given, each a `light-dark(…)` pair: `--tiny-background-color`, `--tiny-color`, `--tiny-accent-color`,
`--tiny-on-accent-color`, `--tiny-critical-color`, `--tiny-navigation-background-color` and `--tiny-navigation-color`.
The rest derive from them in `_tokens.scss`, so a theme sets only those seven:

| Token                              | Derived                                                    |
| ---------------------------------- | ---------------------------------------------------------- |
| `--tiny-faded-color`               | 60% of `--tiny-color`, over nothing                        |
| `--tiny-focus-border-color`        | 60%                                                        |
| `--tiny-border-color`              | 12%                                                        |
| `--tiny-faded-border-color`        | 7%                                                         |
| `--tiny-selected-background-color` | 5%                                                         |
| `--tiny-today-background-color`    | 10%                                                        |
| `--tiny-faded-accent-color`        | 30% of `--tiny-accent-color`, over the background          |
| `--tiny-navigation-…`              | the hover's, active and focus, from the navigation's two   |
| `--tiny-tooltip-background-color`  | `--tiny-color`                                             |
| `--tiny-tooltip-color`             | `--tiny-background-color`                                  |
| `--tiny-overlay-color`             | 70% of `--tiny-background-color`                           |
| `--tiny-backdrop-color`            | black in both                                              |
| `--tiny-shadow`                    | black in both, stronger in the dark                        |
| `--markdown-…`, in the admin only  | from `--tiny-color`, in `tiny.scss`, not in `_styles.scss` |

- "Over nothing" is `color-mix(in srgb, var(--tiny-color) 60%, transparent)`.
- The percentages are of `--tiny-color` as `#333`, which is what `rgb(0 0 0 / 0.8)` looks like on white. With them tiny's
  light colors stay within a shade of what they are.
- `light-dark()` follows `color-scheme`, so there's no `@media`, and native controls and scrollbars follow it too.
- `light-dark()` takes only colors: `--tiny-shadow`'s are each a pair, not the shadow.
- `tokens.scss` sets the same on an app's pages. They stay light unless the app sets a `color-scheme` that isn't.
- `.tiny-backend` has no `color`: after `all: initial` text is the browser's black, and only what sets `--tiny-color` has
  it. It has to be set there, or text wouldn't be the theme's. In light, black text becomes `#333`: look at it, and make
  `--tiny-color` darker if it's too light.

### The switch

- In the dashboard's header, `dashboard/dashboard.svelte`, beside Sign out: the system's, light or dark.
- Kept in `localStorage` with `createLocalStorage`, as the preview's state is, so it's the browser's, not the user's, and
  other tabs follow it. The system's until it's changed.
- `tiny.svelte` sets it as `color-scheme` on `.tiny-backend`: `light dark`, `light` or `dark`. It goes after
  `all: initial`, which resets it.
- `/_admin` renders only in the browser (`ssr = false`), so the first render already has it. The sign-in page an app's
  own page shows renders on the server, which doesn't know it: check that one for a flash.
- Its label and state have to reach screen readers, as the other header buttons' do.

## Step three: themes give the colors

The app names its themes in the Vite plugin's options:

```ts
// vite.config.ts
tiny({ theme: { light: 'github-light', dark: 'github-dark' } });
```

- A name is a theme of Shiki's (`BundledTheme`). A path, relative to the app's root, is a theme of the app's own: VS
  Code's JSON, its comments allowed. A `.tmTheme` (a plist) isn't read: convert it to JSON once.
- `light`, `dark`, or both. With one, the backend is only that, and there's no switch. Without `theme`, the backend has
  tiny's own colors.
- In the options, not in `src/tiny`: the plugin reads the themes when it builds, and it doesn't run the app's
  `src/tiny` files, which are imported with `import.meta.glob` where they're used.

The plugin reads each theme, takes the seven colors, and makes `virtual:tiny/theme.css`, imported by `tiny.svelte` after
`tiny.scss`:

```css
.tiny-backend {
  --tiny-background-color: light-dark(#fff, #24292e);
  --tiny-color: light-dark(#24292e, #e1e4e8);
  /* … */
}
```

- Only the colors reach the browser. The theme files, 8 to 40 KB each, and Shiki don't.
- `@shikijs/themes` becomes a dependency of `@ampatspell/tiny-vite`, used only while building.
- Without `theme`, `virtual:tiny/theme.css` is empty.

### The colors taken

| Token                                | From the theme                                                                                     |
| ------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `--tiny-background-color`            | `editor.background`                                                                                |
| `--tiny-color`                       | `editor.foreground`, `foreground`                                                                  |
| `--tiny-accent-color`                | `textLink.foreground`, `button.background`, `focusBorder`, `badge.background`, `terminal.ansiBlue` |
| `--tiny-on-accent-color`             | white or black, whichever has more contrast with the accent                                        |
| `--tiny-critical-color`              | `errorForeground`, `editorError.foreground`, `terminal.ansiRed`                                    |
| `--tiny-navigation-background-color` | `activityBar.background`, `sideBar.background`                                                     |
| `--tiny-navigation-color`            | `activityBar.foreground`, `sideBarTitle.foreground`; the theme's text if they're too faint         |

- For the accent and the critical color, it's the first with a contrast of at least 3 with the background, worked out as
  the plugin builds. With none, it's tiny's own. A color with alpha is first put over the background.
- A theme without the navigation's keys has the page's background and text there.

### Why the tokens are derived

The first plan had one or two VS Code keys for each token, and tiny's color for one the theme doesn't have. Checked
against the 65 bundled themes on 2026-12-27, that doesn't work:

- VS Code's keys are all optional. `descriptionForeground` and `disabledForeground`, for faded text, are both missing in
  34 themes, `widget.shadow` in 25, `editorHoverWidget.background` in 22. `light-plus` and `dark-plus` have hardly any.
  tiny's color instead is wrong as often as not: a dark grey made for white, in a dark theme.
- Those there can't be counted on. `panel.border` can hardly be told from the background in 17 themes (a contrast below
  1.1), `list.hoverBackground` in 10, `focusBorder` in 31 (below 1.5).
- A regular button is filled with the text's color, so `button.foreground`, made for `button.background`, can't be read on
  it: in `github-dark` both are light.

Derived, borders and hovers show in all of them. What's left is the themes' own:

- `material-theme-lighter`, `aurora-x` and `solarized-light` have text below a contrast of 4.5, so what's derived from it
  is faint too.
- 4 themes have no accent that stands out, and 7 no critical color, and take tiny's, which is a little below 3 in
  `ayu-light`, `light-plus` and `snazzy-light`.

## Step four: highlighted code

Code in the admin is always in tiny's own theme, a light one, whatever `highlight` an app sets in `defineMarkdown()`,
which is for its pages (decided 2026-12-26). From step two on it doesn't match a dark admin:

- The highlighter takes one theme for now. It first has to take a pair (`defaultColor: 'light-dark()'`), for code to
  follow `color-scheme` as the rest does.
- tiny's own theme, `markdown/themes/default.json`, needs a dark one beside it.
- With the plugin's `theme`, the admin's code takes it instead of tiny's. The highlighter loads a theme in the page, so
  the plugin passes it the names, or the imports of the app's own.
- A highlighted block takes its theme's background. `--markdown-code-background` colors inline code, and blocks left
  plain with `false`.

## Changes, by file

Step two:

- `backend/src/lib/_tokens.scss`: the seven pairs, and what's derived.
- `backend/src/lib/tiny.scss`: `color-scheme`, `color`, and markdown's variables for the admin.
- `backend/src/lib/tiny.svelte`: the setting, as `color-scheme`. `dashboard/dashboard.svelte`: the switch.
- `backend/README.md`: dark colors, the switch, and the tokens on an app's pages.
- A changeset, `minor`.

Step three:

- `vite/src/options.ts`: `theme`, documented.
- `vite/src/modules/theme.ts`: `virtual:tiny/theme.css`, and which of light and dark there are, for the switch. Their
  declarations beside the other modules'.
- `vite/src/theme.ts`: reading a theme, by name or path, and the colors taken.
- `vite/package.json`: `@shikijs/themes`.
- `backend/src/lib/tiny.svelte`: imports `virtual:tiny/theme.css`.
- `vite/README.md` and `backend/docs`: `theme`. `backend/agents.md`: a line, as it changes how an app is set up.
- The plugin's watcher: a theme file of the app's own reloads the CSS when it changes.
- `playground/vite.config.ts`: a pair of themes.
- A changeset, `minor`.

Step four: `backend/src/lib/markdown/_highlight.ts` and `parse.ts`, a dark theme in `markdown/themes`, and
`backend/docs/markdown.md`.

## Open questions

- **The accent.** tiny's is red-pink, for a grid's selection and, lighter, the calendar's pills. See in the playground
  whether a theme's link color reads as a selection.
- **The navigation's hover and active.** tiny's get darker, `#222` and `#111` on `#333`. Mixed from the navigation's own
  text they'd get lighter in a dark one. Either mix in black instead, or let tiny's change.
- **The navigation's text.** 6 themes have `activityBar.foreground` below a contrast of 3, `ayu-light` and `min-light`
  among them. Taking the theme's text there isn't checked yet.
- **Relative colors.** `calendar/month/grid/content.svelte` uses
  `rgb(from var(--tiny-selected-background-color) r g b / 1.5%)`, and its pills `hwb(from …)`. Check them in Safari,
  Chrome and Firefox once the variables are a `color-mix()` of a `light-dark()`.
- **The app's own pages.** They aren't in `.tiny-backend`, so `theme` doesn't reach them. Maybe an app wants the same
  colors on them: export them for `:root` too, or leave it to the app.

## Checking it

No tests: `npm run flc`, then in the playground:

- Step two: tiny's light colors against how it looks now. Light, dark and the system's, each with the system light and
  dark: text, borders, focus, the navigation and its menu on a narrow screen, dropdowns, tooltips, confirmations, grids,
  the calendar, forms and a markdown field's Preview. Another tab follows the switch, and a reload keeps it.
- Step three: the same with `github-*`, `vitesse-*`, `catppuccin-latte` and `-mocha`, `one-light` with `one-dark-pro`, and
  the difficult ones: `light-plus` with `dark-plus`, and `min-light`. Only `light`, and only `dark`: no switch.
- A theme of the playground's own, as JSON with comments: it loads, and a change to it shows without a restart.
- Without `theme`: tiny's own colors, and `virtual:tiny/theme.css` empty.
- `npm run build -w playground`: the CSS holds only the colors, and `theme` puts no theme file in the browser's chunks.
- Step four: code in the Preview matches the admin in both, with a fenced block left plain.
