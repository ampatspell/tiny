# Markdown

`markdown/markdown.svelte` renders markdown, `<Markdown {source} />`, in which a tag renders one of the app's
components: `<Goose name="Zeeba" />`, or with content, `<Goose>a *honk*</Goose>`, which the component gets as its
`children`, rendered markdown. A component alone on its line renders as a block; with markdown around it in a line, in
its paragraph, as written, with no whitespace of its own. Content between blank lines is markdown's blocks:

```md
Inline: <Goose name="Zeeba" />, then a comma.

<Note kind="warning">

A block, with _markdown_ and a list:

- one

</Note>
```

Besides CommonMark, it has GitHub's `~~strikethrough~~`, with two tildes only, so `~5 to ~10` stays as written. Tags are
parsed as MDX's JSX ([micromark-extension-mdx-jsx](https://github.com/micromark/micromark-extension-mdx-jsx)), without
its expressions or imports: attributes are text, `name="value"`, or `true` without one (`<Goose loud />`). There's no
HTML: `<div>` is a tag like any other, and a `<` followed by a letter that isn't one is escaped, `\<`. A tag the app
doesn't define, or attributes its schema won't take, render as an error in their place; markdown that doesn't parse,
such as a tag left open or a link written `<https://…>`, renders its error instead.

Markdown by someone you don't trust is safe to render: a link's URL has to be relative, `http:`, `https:`, `mailto:` or
`tel:`, and an image's relative, `http:`, `https:` or `data:`. Any other, such as `javascript:`, is left out, and the
link's text stays. That's for markdown's own links and images: a component that takes a URL has to check it, in its
`schema`.

The components are `components` in the default export of `src/tiny/markdown.ts`: each defined with `component()`,
named by its key, with a valibot `schema` that checks its attributes and gives its props, checked against the
component's. Without a schema, the attributes are its props as they are.

```ts
// src/tiny/markdown.ts
import { component, defineMarkdown } from '@ampatspell/tiny/markdown/define';
import * as v from 'valibot';
import Goose from './markdown/goose.svelte';

export default defineMarkdown({
  components: {
    Goose: component({
      component: Goose,
      schema: v.object({ name: v.optional(v.string()), loud: v.optional(v.literal(true)) }),
    }),
  },
});
```

`src/tiny/tiny.d.ts` registers it (`markdown: typeof import('./markdown').default`), for the variants' names below.

## Variants and highlighted code

Markdown renders in a variant, by name, which can look different from the others: its fenced code can be highlighted
in a theme of its own, and its components know which they're in. `default` and `backend`, the admin's, always exist:
`default` is markdown's when none is chosen, such as on the app's pages, and its options are every variant's too. An
app sets them in `variants`, and adds variants of its own there:

```ts
export default defineMarkdown({
  components: { … },
  variants: {
    default: { highlight: { theme: 'github-light' } },
    docs: { highlight: { theme: 'nord' } },
    email: { highlight: false },
  },
});
```

Here the app's pages and the admin are `github-light`, `docs` is `nord`, and `email`'s code is plain.

- A variant's options are `default`'s, and its own over them, option by option: `highlight: false` turns it off.
  `backend` without an entry is `default`; `docs: {}` only names a variant, to be `default` too. For the app's pages to
  look different from the admin, parse them in a variant of their own, such as `site`.
- Without `variants`, the options go beside `components`, and are `default`'s, so every variant's:
  `defineMarkdown({ components, highlight: { theme: 'github-light' } })`. With `variants`, they can't.
- Without a theme, its own or `default`'s, a variant's code is plain, and nothing of the highlighter loads.
- A variant is chosen where markdown is parsed: `<Markdown {source} variant="docs" />`, which without one is `backend`
  in the admin and `default` elsewhere, or `parse(source, { variant: 'docs' })`. A tree keeps it: `tree.svelte` renders
  in the variant the tree was parsed in. The names are typed, `Tiny.MarkdownVariant`, once `tiny.d.ts` registers
  `markdown`.
- Each component gets `variant` as a prop, beside its attributes and `children`, `variant: Tiny.MarkdownVariant`. Its
  `schema` gives the props without them, and a tag can't set `variant`: `<Goose variant="…" />` is an error.

Code is highlighted with [Shiki](https://shiki.style), which colors it as VS Code does, with its grammars:

- A theme is one of [Shiki's](https://shiki.style/themes) by name, or one of the app's own, a function that imports
  it: `{ theme: () => import('./markdown/themes/mine.json') }`. That's a TextMate theme as JSON, as VS Code's are, its
  `tokenColors` (or a `.tmTheme`'s `settings`) and its `colors`' `editor.background` and `editor.foreground`. Vite's
  JSON import doesn't take comments, so take them out; a `.tmTheme` is a plist, to convert to JSON once.
- A block takes its theme's background and foreground, as its colors are made for them, inside a border of
  `--markdown-border-color`, so a white theme's blocks show on a white page. Inline code isn't highlighted, and keeps
  `--markdown-code-background`. A theme is one for light and dark, for now.
- A language loads the first time a block names it, any of [Shiki's](https://shiki.style/languages), by name or alias
  (` ```ts `, ` ```sh `), case ignored. A block without one, or in one Shiki doesn't have, is in the theme's colors,
  without highlighting.
- What fails to load, a language or the theme, such as offline, leaves those blocks plain, and a later parse tries
  again: highlighting never fails a parse.
- In the browser, the highlighter, each language and each theme are a chunk of their own: the highlighter about 70 KB
  gzipped, a language 3 to 17 KB, a theme 2 to 5 KB. A page that renders a tree parsed on the server loads none of it.

It renders in a `.markdown` element. The admin's previews style it with `@ampatspell/tiny/markdown/markdown.scss`'s
rules: spacing between blocks, headings, lists, quotes, code and rules, none above the first block or below the last.
In the admin it renders in `.tiny-markdown` instead, so the app's pages get none of the admin's styles, and the admin
none of the app's `.markdown` rules, even with them loaded by the root layout, which wraps the admin too. An app's own
styles can use the file, and change its custom properties or its rules after it:

```scss
// src/lib/markdown.scss
@use '@ampatspell/tiny/markdown/markdown.scss';

.markdown {
  // Also --markdown-line-height, -list-line-height, -faded-color, -border-color, -code-background, -code-font-family
  --markdown-spacing: 1em;
  h1 {
    font-family: 'Raleway', sans-serif;
  }
}
```

Its rules are `.markdown <element>`, so an app's rule with the same selector wins as it comes later; one written
`.markdown :where(…)` loses.

The parser loads on first use (`loadMarkdown()` from `@ampatspell/tiny/markdown/parse`), in the browser in a chunk of
its own; then `markdown.svelte` parses as `source` changes, as typed, the last render shown while a language loads. To
keep the parser and the highlighter out of a page's browser code, parse on the server, in a remote function, and render
the tree with `markdown/tree.svelte`:

```ts
import { loadMarkdown } from '@ampatspell/tiny/markdown/parse';

const { parse } = await loadMarkdown();
const { tree, error } = await parse(source, { variant: 'docs' }); // <Tree {tree} />
```

`parse` runs in the app's code, in the browser, a request, or a [job](server.md#work-that-outlives-a-request): it
reads the variants from `src/tiny/markdown.ts` through the Vite plugin, so not in a script outside the app's build.

`formatMarkdown(source)` from `@ampatspell/tiny/markdown/format` resolves to the markdown formatted by
[Prettier](https://prettier.io): its headings, lists, emphasis and spacing, as Prettier writes them, such as for a
Format button by an editor. Prettier reads tags as raw HTML, so it leaves them as written, and the text in a component
without blank lines inside it too. It loads on first use, in the browser in a chunk of its own.
