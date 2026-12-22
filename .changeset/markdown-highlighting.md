---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
'@ampatspell/tiny-cli': minor
---

Markdown highlights fenced code with [Shiki](https://shiki.style), in variants: markdown renders in `default`, `backend` (the admin's) and the app's own, each with a theme for its code, one of Shiki's by name or the app's own as JSON. Highlighting is off until a variant has a theme; a language loads the first time a block names it, and what fails to load leaves its blocks plain. Each component gets the variant it renders in as `variant`. A code block has a border, in `--markdown-border-color`, so a white theme's blocks show on a white page.

What changes for an app:

- `defineMarkdown()` takes an object: `defineMarkdown({ components: { … } })` instead of a function giving the components, with `variants: { default: { highlight: { theme: 'github-light' } } }` beside them, or `highlight` alone, as `default`'s.
- `parse` is async: `const { tree, error } = await parse(source, { variant })`. A tree renders in the variant it was parsed in. `markdown.svelte` takes `variant`.
- `src/tiny/tiny.d.ts` registers `markdown: typeof import('./markdown').default`, for `Tiny.MarkdownVariant`: run `tiny generate bootstrap` to copy it again.
