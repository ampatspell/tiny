---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
'@ampatspell/tiny-cli': minor
---

Markdown highlights fenced code with [Shiki](https://shiki.style), by default in tiny's own theme, with the colors of [ember-cli-zuglet's website](https://ember-cli-zuglet.web.app). `highlight` in `defineMarkdown()` sets the default theme and others by name, one of Shiki's or the app's own as JSON, and `false` leaves code plain, everywhere or for a name; `backend`, the admin's, is the default unless `themes` names it. A language loads the first time a block names it, and what fails to load leaves its blocks plain. A code block has a border, in `--markdown-border-color`, so a white theme's blocks show on a white page.

What changes for an app:

- Fenced code is highlighted unless `highlight: false`, for the app's pages too.
- `defineMarkdown()` takes an object: `defineMarkdown({ components: { … } })` instead of a function giving the components, with `highlight: { theme: 'github-light', themes: { docs: 'nord' } }` beside them.
- `parse` is async: `const { tree, error } = await parse(source, { highlight: 'docs' })`. `markdown.svelte` takes `highlight`, the name of a theme.
- `src/tiny/tiny.d.ts` registers `markdown: typeof import('./markdown').default`, for `Tiny.MarkdownHighlight`, the themes' names: run `tiny generate bootstrap` to copy it again.
