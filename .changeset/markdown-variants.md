---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
'@ampatspell/tiny-cli': minor
---

Markdown has variants, each with its own components, highlighted code and theme: `defineMarkdown(() => ({ default: markdown({ components, highlight, theme }), docs: markdown({ … }) }))`, rendered with `<Markdown {source} variant="docs" />` or parsed with `parse(source, { variant: 'docs' })`. An option a variant doesn't have is the `default` one's. `theme` is a Svelte component that the markdown renders inside, as its `children`, for styles over the app's `.markdown` ones. A markdown field takes a `variant`, whose components its Preview renders; the admin's styles and highlighting are the same in each.

They replace highlight themes by name: `highlight.themes`, the `highlight` prop and `Tiny.MarkdownHighlight` are gone. The admin's code is always in the admin's themes.
