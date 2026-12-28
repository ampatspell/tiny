---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
---

An app can set the admin's colors, for light and for dark: `tiny({ theme: { light: { colors: { 'accent-color': '#f29718' } }, dark: { colors: { 'background-color': '#242936' } } } })`. A name is that of a design token, without the `--tiny-`, and a value any CSS color. Those left out are tiny's own, which `defaultTheme()`, or `defaultLight()` and `defaultDark()`, give, and `defaultLightColors` and `defaultDarkColors` have, all of them.

The admin's highlighted code is in Shiki's `one-light` and `nord`, or two others of its themes: `tiny({ theme: { light: { highlight: 'github-light' }, dark: { highlight: 'github-dark' } } })`. An app's pages have the light one, unless a variant of markdown has another `highlight`: tiny has no theme of its own anymore.

Tiny's own colors are those of Tomorrow in light and of One Monokai, a theme of VS Code's, in the dark, except the accent, which is the same in both. The navigation is light too, in light.
