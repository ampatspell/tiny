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

The components are the default export of `src/tiny/markdown.ts`: each defined with `component()`, named by its key,
with a valibot `schema` that checks its attributes and gives its props, checked against the component's. Without a
schema, the attributes are its props as they are.

```ts
// src/tiny/markdown.ts
import { component, defineMarkdown } from '@ampatspell/tiny/markdown/define';
import * as v from 'valibot';
import Goose from './markdown/goose.svelte';

export default defineMarkdown(() => ({
  Goose: component({
    component: Goose,
    schema: v.object({ name: v.optional(v.string()), loud: v.optional(v.literal(true)) }),
  }),
}));
```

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
its own; then `markdown.svelte` parses as `source` changes, as typed. To keep the parser out of a page's browser code,
parse on the server, in a remote function, and render the tree with `markdown/tree.svelte`:

```ts
import { loadMarkdown } from '@ampatspell/tiny/markdown/parse';

const { parse } = await loadMarkdown();
const { tree, error } = parse(source); // <Tree {tree} />
```

`formatMarkdown(source)` from `@ampatspell/tiny/markdown/format` resolves to the markdown formatted by
[Prettier](https://prettier.io): its headings, lists, emphasis and spacing, as Prettier writes them, such as for a
Format button by an editor. Prettier reads tags as raw HTML, so it leaves them as written, and the text in a component
without blank lines inside it too. It loads on first use, in the browser in a chunk of its own.
