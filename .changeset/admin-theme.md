---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
---

An app can set the admin's colors, for light and for dark: `tiny({ theme: { light: { 'accent-color': '#f29718' }, dark: { 'background-color': '#242936' } } })`. A name is that of a design token, without the `--tiny-`, and a value any CSS color. Those left out are tiny's own.

The admin's highlighted code is in VS Code's own themes, `light-plus` and `dark-plus`. An app's pages have `light-plus` too, unless a variant of markdown has another `highlight`: tiny has no theme of its own anymore.
