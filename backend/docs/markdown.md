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

Besides CommonMark, it has GitHub's tables and `~~strikethrough~~`, with two tildes only, so `~5 to ~10` stays as
written. A table's delimiter row aligns its columns (`:--`, `:-:`, `--:`), its cells take inline markdown and inline
components, and `\|` is a pipe in a cell; a table wider than its column scrolls sideways. Tags are parsed as MDX's JSX
([micromark-extension-mdx-jsx](https://github.com/micromark/micromark-extension-mdx-jsx)), without its expressions or
imports: attributes are text, `name="value"`, or `true` without one (`<Goose loud />`). There's no HTML: `<div>` is a
tag like any other, and a `<` followed by a letter that isn't one is escaped, `\<`. A tag the app doesn't define, or
attributes its schema won't take, render as an error in their place; markdown that doesn't parse, such as a tag left
open or a link written `<https://…>`, renders its error instead.

Markdown by someone you don't trust is safe to render: a link's URL has to be relative, `http:`, `https:`, `mailto:` or
`tel:`, and an image's relative, `http:`, `https:` or `data:`. Any other, such as `javascript:`, is left out, and the
link's text stays. That's for markdown's own links and images: a component that takes a URL has to check it, in its
`schema`.

The components are `default`'s in the default export of `src/tiny/markdown.ts`: each defined with `component()`,
named by its key, with a valibot `schema` that checks its attributes and gives its props, checked against the
component's. Without a schema, the attributes are its props as they are.

```ts
// src/tiny/markdown.ts
import { component, defineMarkdown, markdown } from '@ampatspell/tiny/markdown/define';
import * as v from 'valibot';
import Goose from './markdown/goose.svelte';

export default defineMarkdown(() => ({
  default: markdown({
    components: {
      Goose: component({
        component: Goose,
        schema: v.object({ name: v.optional(v.string()), loud: v.optional(v.literal(true)) }),
      }),
    },
  }),
}));
```

`src/tiny/tiny.d.ts` registers it (`markdown: typeof import('./markdown').default`), for the names of its
[variants](#variants).

## Variants

`default` is a variant of markdown, defined with `markdown()`, and an app can have others, by name, each with its own
components, highlighted code and theme:

```ts
import Landing from './markdown/landing.svelte';

export default defineMarkdown(() => ({
  default: markdown({ components: { … }, highlight: { theme: 'github-light' } }),
  landing: markdown({ components: { … }, theme: Landing }),
  docs: markdown({ highlight: { theme: 'nord' } }),
  comments: markdown({ components: {}, highlight: false }),
}));
```

```svelte
<Markdown {source} variant="landing" />
```

- Without a `variant`, markdown renders in `default`. It can be left out: then it has no components, and code is in
  the [default themes](#highlighted-code).
- An option a variant doesn't have is `default`'s. One it has replaces `default`'s, whole: `comments` has no components,
  and `landing` only its own. To share some, spread them: `{ ...shared, Section: component({ … }) }`.
- The variant is given where markdown is parsed: `<Markdown {source} variant="docs" />` or
  `parse(source, { variant: 'docs' })`. The tree keeps its name, so `tree.svelte` renders it in the same one.
- A name that isn't defined renders an error. The names are typed, `Tiny.MarkdownVariant`, once `tiny.d.ts` registers
  `markdown`.
- `theme` is a variant's styles, a component its markdown renders in, see [Styles](#styles).
- In the admin, a variant has only its components: the styles are the admin's, and code is always highlighted in
  the admin's themes. A field whose text a page renders in a variant names it, for its Preview:
  `string('body', { type: 'textarea', format: 'markdown', variant: 'landing' })`.

## Highlighted code

Fenced code is highlighted, by default in the themes of [`src/tiny/theme.ts`](theme.md#highlighted-code), `one-light` on
a light page and `nord` on a dark one unless they're set. A [variant](#variants)'s `highlight: { theme: 'github-light'
}` sets one for both, and `highlight: false` leaves its code plain; `default`'s is for every variant without one of its
own. When it's plain, nothing of the highlighter loads; nor does it for markdown without a fenced block. A tree is
highlighted as it's parsed, so `tree.svelte` renders it as it is.

It's highlighted with [Shiki](https://shiki.style), which colors code as VS Code does, with its grammars:

- A theme is one of [Shiki's](https://shiki.style/themes) by name, or one of the app's own, a function that imports
  it: `theme: () => import('./markdown/themes/mine.json')`. That's a TextMate theme as JSON, as VS Code's are, its
  `tokenColors` (or a `.tmTheme`'s `settings`) and its `colors`' `editor.background` and `editor.foreground`. Vite's
  JSON import doesn't take comments, so take them out; a `.tmTheme` is a plist, to convert to JSON once.
- A block takes its theme's background and foreground, as its colors are made for them, inside a border of
  `--markdown-border-color`, so a white theme's blocks show on a white page. Inline code isn't highlighted, and keeps
  `--markdown-code-background`.
- The dark theme is for pages in [`tiny.svelte`](pages.md), which are light or dark as the admin is. Any other page has the
  light one, unless its CSS sets a dark `color-scheme`. A browser without `light-dark()` shows code in the two plain.
- In the admin, code is in the themes of `src/tiny/theme.ts` whatever a variant's `highlight`.
- A language loads the first time a block names it, any of [Shiki's](https://shiki.style/languages), by name or alias
  (` ```ts `, ` ```sh `), case ignored. A block without one, or in one Shiki doesn't have, is in the theme's colors,
  without highlighting.
- What fails to load, a language or the theme, such as offline, leaves those blocks plain, and a later parse tries
  again: highlighting never fails a parse.
- In the browser, the highlighter, each language and each theme are a chunk of their own: the highlighter about 70 KB
  gzipped, a language 3 to 17 KB, a theme 2 to 5 KB. A page that renders a tree parsed on the server loads none of it.

## Styles

It renders in a `.markdown` element. The admin's previews style it with `@ampatspell/tiny/markdown/markdown.scss`'s
rules: spacing between blocks, headings, lists, quotes, code, tables and rules, none above the first block or below the
last. In the admin it renders in `.tiny-markdown` instead, so the app's pages get none of the admin's styles, and the
admin none of the app's `.markdown` rules, even with them loaded by the root layout, which wraps the admin too. An app's
own styles can use the file, and change its custom properties or its rules after it:

```scss
// src/lib/markdown.scss
@use '@ampatspell/tiny/markdown/markdown.scss';

.markdown {
  // Also --markdown-line-height, -faded-color, -border-color, -code-background, -code-font-family, -code-border-size,
  // -table-border-size
  --markdown-spacing: 1em;
  h1 {
    font-family: 'Raleway', sans-serif;
  }
}
```

Its rules are `.markdown <element>`, so an app's rule with the same selector wins as it comes later; one written
`.markdown :where(…)` loses.

A [variant](#variants)'s own styles are in its `theme`, a component that markdown renders inside, as its `children`:

```svelte
<!-- src/tiny/markdown/landing.svelte -->
<script lang="ts">
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

<div class="landing">
  {@render children()}
</div>

<style lang="scss">
  .landing {
    :global(.markdown) {
      --markdown-spacing: 1.5em;
    }
    :global(h1) {
      font-size: 3em;
    }
  }
</style>
```

- `children` is the `.markdown` element, so the app's `.markdown` rules apply too, and the theme's own win over them. The
  custom properties are set on `:global(.markdown)`, as it has values of its own for them.
- Markdown's elements aren't the component's own, so Svelte needs `:global(…)` for them, under a class of the theme's:
  then its rules reach no other markdown.
- `default` can have one as well, which is then every variant's without a `theme`.

## Parsing it on the server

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
reads the variants from `src/tiny/markdown.ts` through the Vite plugin, so not in a script outside the app's build. For
a page in the admin, give it `isBackend: true` too, for code in the admin's themes, as `markdown.svelte` does there.

## Formatting it

`formatMarkdown(source)` from `@ampatspell/tiny/markdown/format` resolves to the markdown formatted by
[Prettier](https://prettier.io): its headings, lists, emphasis and spacing, as Prettier writes them, such as for a
Format button by an editor. Prettier reads tags as raw HTML, so it leaves them as written, and the text in a component
without blank lines inside it too. It loads on first use, in the browser in a chunk of its own.
