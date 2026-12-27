---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
---

The admin can take its colors from VS Code themes, for light and for dark: `tiny({ theme: { light: 'github-light', dark: 'github-dark' } })`. A name is one of Shiki's themes, and a path to a `.json` file one of the app's own. Buttons, inputs, popups, and what's selected, checked or focused have the theme's colors too, where they can be read. With only one of the two, the admin is always that, without a switch.

The admin's highlighted code is in the same themes, or in VS Code's own, `light-plus` and `dark-plus`. An app's pages have `light-plus` too, unless a variant of markdown has another `highlight`: tiny has no theme of its own anymore.
