---
'@ampatspell/tiny': minor
'@ampatspell/tiny-vite': minor
---

Markdown with components: `markdown/markdown.svelte` renders markdown in which a tag such as `<Goose name="Zeeba" />`
renders a component the app defines in `src/tiny/markdown.ts` (`defineMarkdown()` from
`@ampatspell/tiny/markdown/define`), its attributes checked by a valibot schema. Besides CommonMark, it has `~~strikethrough~~`. Its parser loads on first use, in a
chunk of its own; `loadMarkdown()` from `@ampatspell/tiny/markdown/parse` parses on the server, for `tree.svelte`. `formatMarkdown()` from
`@ampatspell/tiny/markdown/format` formats markdown with Prettier, loaded on first use.
