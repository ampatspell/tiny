---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
---

An app can set the admin's colors, for light and for dark: `tiny({ theme: { light: { colors: { 'accent-color': '#f29718' } }, dark: { colors: { 'background-color': '#242936' } } } })`. A name is that of a design token, without the `--tiny-`, and a value any CSS color. Those left out are tiny's own, which `defaultTheme()`, or `defaultLight()` and `defaultDark()`, give, and `defaultLightColors` and `defaultDarkColors` have, all of them.

The admin's highlighted code is in VS Code's own themes, `light-plus` and `dark-plus`, or two others of Shiki's: `tiny({ theme: { light: { highlight: 'github-light' }, dark: { highlight: 'github-dark' } } })`. An app's pages have `light-plus` too, unless a variant of markdown has another `highlight`: tiny has no theme of its own anymore.
