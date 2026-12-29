# Theme

`src/tiny/theme.ts` sets how tiny looks: its colors, for light and for dark, its font and text sizes, and the themes of
highlighted code. The file is optional, and so is all that's in it: what's left out is tiny's own, `light` or `dark` as
a whole too. `tiny generate theme` adds one with tiny's own main colors and font, to edit.

```ts
// src/tiny/theme.ts
import { defineTheme } from '@ampatspell/tiny/theme';

export default defineTheme(() => ({
  light: {
    highlight: 'github-light',
    colors: {
      'accent-color': '#f29718',
    },
  },
  dark: {
    highlight: 'github-dark',
    colors: {
      'background-color': '#242936',
      'color': '#cccac2',
      'accent-color': '#ffcc66',
      'checked-background-color': 'var(--tiny-accent-color)',
      'checked-color': '#000',
    },
  },
  font: {
    'font-size': '16px',
  },
}));
```

The admin is light or dark, as the system is or as picked in the dashboard (see
[Light and dark](../README.md#light-and-dark)). The colors and the font are design tokens, such as
`var(--tiny-accent-color)`: in the admin, and on the app's own pages, for those that
[use them](../README.md#tinys-design-on-an-apps-pages).

They are in a `<style>` in each page's head, so a Content Security Policy has to allow inline styles in its `style-src`:
without it, the admin has no colors.

## Only light, or only dark

`null` turns one off:

```ts
export default defineTheme(() => ({
  dark: null,
}));
```

The admin is always light then, whatever the system is, and the dashboard has no switch. With `light: null` it's always
dark, and so are tiny's colors on the app's own pages: set `color-scheme: dark` on `:root` there too, for the browser's own
scrollbars and controls. Both can't be `null`: the type check says so.

## Which one is picked

`useColorScheme()` has it, for a component on any page, the app's own included:

```svelte
<script lang="ts">
  import { useColorScheme } from '@ampatspell/tiny/color-scheme.svelte';

  const scheme = useColorScheme();
</script>

<div class={['page', `scheme-${scheme.picked}`]}>…</div>

<style>
  .scheme-system {
    color-scheme: light dark;
  }

  .scheme-light {
    color-scheme: light;
  }

  .scheme-dark {
    color-scheme: dark;
  }
</style>
```

- `picked` is `system`, `light` or `dark`, or the only one the theme has.
- `current` is the one that shows, `light` or `dark`, and follows the system if that's what's picked. It's for what CSS
  can't color, such as a map or a chart. For colors, use `picked` as above, and `light-dark()`: they're right from the first
  render.
- `pick()` picks one, as the dashboard's switch does, for the admin and the app's other tabs too.
- `isFixed` is whether there's nothing to pick, as the theme has only one.

A page in [`tiny.svelte`](pages.md) has the `color-scheme` set already. The server renders with what's picked, but for
prerendered pages, which don't know it.

Nor does the server know the system's scheme, so there `current` is the theme's `fallback` when that's what's picked:
`light`, unless `src/tiny/theme.ts` sets it. In the browser it's then the system's:

```ts
export default defineTheme(() => ({
  fallback: 'dark',
}));
```

## Colors

A color's name is that of its token, `--tiny-background-color`, without the `--tiny-`: an editor suggests them,
and the type check catches one that doesn't exist. Its value is any CSS color, `var()` of another token included. Many
follow from others, so a few go a long way:

| Color                                                                                                                                | Unless it's set                                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| `background-color`, `color`, `accent-color`, `on-accent-color`, `critical-color`                                                     | tiny's own                                                                            |
| `navigation-background-color`, `navigation-color`, and its `-hover-background-color`, `-active-background-color` and `-border-color` | tiny's own                                                                            |
| `border-color`, `faded-border-color`, `selected-background-color`, `today-background-color`                                          | The text's, faint, or in the dark a light one in the page's hue                       |
| `faded-color`, `focus-border-color`                                                                                                  | The text's, faded                                                                     |
| `faded-accent-color`                                                                                                                 | The accent, faded                                                                     |
| `card-background-color`, a popup's                                                                                                   | The page's, in the dark tiny's own                                                    |
| `input-background-color`                                                                                                             | The page's, in the dark a little lighter                                              |
| `button-background-color`, `button-color`                                                                                            | The text's and the page's, in the dark a little lighter than the page, and the text's |
| `checked-background-color`, `checked-color`, a checkbox's and a calendar's selected day's                                            | As a button's, in the dark lighter                                                    |
| `tooltip-background-color`, `tooltip-color`                                                                                          | The text's and the page's, in the dark a little lighter than the page, and the text's |
| `overlay-color`, over a file, and `backdrop-color`, behind the navigation's menu                                                     | The page's, faded, and black, faded                                                   |
| `navigation-focus-border-color`                                                                                                      | The navigation's text, faded                                                          |

Each is light or dark by the `color-scheme` where it's used. A browser too old for `light-dark()`, from before the middle
of 2024, has the light ones.

## Font

| Name               | Unless it's set            | What it's for         |
| ------------------ | -------------------------- | --------------------- |
| `font-family`      | `'Ubuntu Mono', monospace` | All text              |
| `font-size`        | `15px`                     | Most text             |
| `font-size-medium` | `14px`                     | Text a little smaller |
| `font-size-small`  | `13px`                     | The smallest text     |
| `font-weight`      | `400`                      | Text that isn't bold  |

They are light's and dark's both. Another font is also in `load`, what's loaded from
[Google Fonts](https://fonts.google.com) on every page, as `@ampatspell/tiny/fonts.svelte` takes it. Without it, that's
Ubuntu Mono:

```ts
export default defineTheme(() => ({
  font: {
    'load': { families: { 'JetBrains Mono': { wght: [400, 700] } }, display: 'swap' },
    'font-family': "'JetBrains Mono', monospace",
  },
}));
```

With `load: false` nothing is loaded, for a font that the app has itself.

## Highlighted code

`highlight` is one of [Shiki's themes](https://shiki.style/themes). Without it, that's `ayu-light` or `nord`. A block of
code has its theme's background. They're for the admin, and the default on an app's own pages, for
[markdown](markdown.md#highlighted-code).

## Tiny's own

`defaultLight()` and `defaultDark()` give tiny's own themes, with what they're given changed, and `defaultTheme()` both,
what an app has without `src/tiny/theme.ts`. Their colors are `defaultLightColors` and `defaultDarkColors`, all of them, to
take one from, and the font is `defaultFont`:

```ts
import { defaultLightColors, defineTheme } from '@ampatspell/tiny/theme';

export default defineTheme(() => ({
  dark: { colors: { 'critical-color': defaultLightColors['critical-color'] } },
}));
```
