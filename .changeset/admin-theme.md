---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
---

An app can set tiny's colors, the admin's and those its own pages use, for light and for dark, in an optional `src/tiny/theme.ts`: `export default defineTheme(() => ({ light: { colors: { 'accent-color': '#f29718' } }, dark: { colors: { 'background-color': '#242936' } } }))`, from `@ampatspell/tiny/theme`. A name is that of a design token, without the `--tiny-`, and a value any CSS color. Those left out are tiny's own, which `defaultTheme()`, or `defaultLight()` and `defaultDark()`, give, and `defaultLightColors` and `defaultDarkColors` have, all of them.

`dark: null` turns the dark one off, and `light: null` the light one: the admin is always the other then, and the dashboard has no switch.

The admin's highlighted code is in Shiki's `ayu-light` and `nord`, or two others of its themes, a theme's `highlight`: `light: { highlight: 'github-light' }`. An app's pages have the light one, and those in `tiny.svelte` both, as the admin. A variant of markdown can have another `highlight`: tiny has no theme of its own anymore.

An app can set tiny's font and text sizes there too, for light and dark both: `font: { 'font-family': …, 'font-size': '16px' }`, with `load` for the Google Fonts to load, in place of Ubuntu Mono, or `false` for none.

All of them are tiny's design tokens (`--tiny-color`, `--tiny-border-color`, `--tiny-font-size`, …), now on every page of an app, for its pages to look as the admin does, or to use its components, such as `button/button.svelte`. They are in a `<style>` in the page's head, which a Content Security Policy has to allow. An app can change one for its pages only, on `:root`: the admin keeps its own.

Tiny's own colors are those of Ayu Light in light, on a white page, and of One Monokai, a theme of VS Code's, in the dark, except the accent, which is the same in both. The navigation is light too, in light.
