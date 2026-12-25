---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
'@ampatspell/tiny-cli': minor
---

Markdown has variants, each with its own components, highlighted code and theme: `defineMarkdown({ components, highlight, theme, variants: { docs: { components, highlight, theme } } })`, rendered with `<Markdown {source} variant="docs" />` or parsed with `parse(source, { variant: 'docs' })`. An option a variant doesn't have is the `default` one's. `theme` is a Svelte component that the markdown renders inside, as its `children`, for styles over the app's `.markdown` ones. A markdown field takes a `variant`, whose components its Preview renders; the admin's styles and highlighting are the same in each.

Breaking, as variants replace the names of highlight themes:

- `highlight: { themes: { docs: 'nord' } }` is `variants: { docs: { highlight: { theme: 'nord' } } }`, and `email: false` is `email: { highlight: false }`. `theme: false` is `highlight: false`.
- `<Markdown highlight="docs" />` and `parse(source, { highlight: 'docs' })` take `variant` instead, and `Tiny.MarkdownHighlight` is `Tiny.MarkdownVariant`. A name that isn't defined is an error, not the default theme.
- The admin's code is always in tiny's theme, whatever `highlight` says: there's no `backend` theme to set.
