<script lang="ts">
  import Button from '@ampatspell/tiny/button/button.svelte';
  import Markdown from '@ampatspell/tiny/markdown/markdown.svelte';
  import Page from '@ampatspell/tiny/page/page.svelte';

  // Everything markdown renders, to see `@ampatspell/tiny/markdown/markdown.scss` style it in the admin: CommonMark,
  // `~~strikethrough~~`, tables, and fenced code highlighted in each of `src/tiny/markdown.ts`'s themes, picked in the header.
  // In this template literal a backtick is \`, markdown's backslash \\, and a closing script tag </${'script'}>, as Svelte
  // would end this script at a plain one.
  const themes: Tiny.MarkdownHighlight[] = ['backend', 'default', 'github', 'dark', 'nord', 'plain'];
  let highlight = $state<Tiny.MarkdownHighlight>('backend');

  const source = `
# Heading 1

A paragraph under the first heading, with **strong**, _emphasis_, ***both at once***, ~~strikethrough~~,
\`inline code\`, and a [link](https://example.com "With a title"). Then a second sentence, long enough to wrap onto
another line at most widths, so the line height shows.

## Heading 2

Another paragraph, with a [reference link][ref] and an [inline one to an anchor](#heading-3). A hard line break\\
follows a backslash, and this line starts after it.\\
And one more.

Relative links, within the app: [the site's root](/), [the daily photos](/daily), [the admin's dashboard](/_admin),
[this page's parent](..), [this very page](./markdown), and [one with a query and an anchor](?view=all#lists).

[ref]: https://example.com/reference

### Heading 3

Escaped characters stay as they are: \\*not emphasis\\*, \\_not either\\_, \\\`not code\\\`, \\# not a heading, and \\<Tag />
not a component.

#### Heading 4

A long word, to see it wrap: Pneumonoultramicroscopicsilicovolcanoconiosis-and-then-some-more-hyphenated-words-joined-up.
And a long URL as a link: [https://example.com/a/very/long/path/that/goes/on/and/on/without/any/spaces/at/all](https://example.com).

##### Heading 5

Text under a fifth-level heading.

###### Heading 6

Text under a sixth-level heading.

Setext heading 1
================

Setext heading 2
----------------

## Lists

- An unordered list
- With a second item, which is long enough to wrap onto another line at most widths, to show how a wrapped item lines up
  with its first line
- And a nested list:
  - Nested item
  - Another, with **strong** and \`code\`
    - A third level
- Back at the first level

1. An ordered list
2. Second
3. Third, with a nested unordered list:
   - Nested
   - Nested again
4. Fourth

7. An ordered list that starts at 7
8. Eight
9. Nine
10. Ten, with two digits

* A loose list, with blank lines between its items

* So each item is a paragraph

* And has a paragraph's spacing

- An item with two paragraphs.

  Its second paragraph, indented under it.

- An item with a quote in it:

  > Quoted inside a list item.

## Quotes

> A blockquote, with **strong** and _emphasis_, long enough to wrap onto another line at most widths, so the border
> runs the height of it.
>
> A second paragraph in the same quote.
>
> > A nested quote.
>
> - A list in a quote
> - And another item
>
> ### A heading in a quote

## Code

In the theme picked in the header: \`backend\`, the admin's, is \`default\`, tiny's own. Inline code stays plain, as
\`const a = 1\`.

A fenced code block, with a language:

\`\`\`ts
const greet = (name: string) => {
  // A comment, and a line long enough to scroll sideways rather than wrap, as code doesn't wrap: lorem ipsum dolor sit amet
  return \`Hello, \${name}!\`;
};
\`\`\`

Svelte, with its script and style:

\`\`\`svelte
<script lang="ts">
  let { name = 'Zeeba' }: { name?: string } = $props();
  let count = $state(0);
</${'script'}>

<button onclick={() => count++}>{name} honked {count} times</button>

<style lang="scss">
  button {
    color: #ff6660;
  }
</style>
\`\`\`

SCSS:

\`\`\`scss
.markdown {
  --markdown-spacing: 1em;
  h1 {
    font-family: 'Raleway', sans-serif;
  }
}
\`\`\`

Shell, by its alias:

\`\`\`sh
npm run tiny -w playground -- generate migration add-geese
echo "done" # a comment
\`\`\`

JSON, its language in capitals:

\`\`\`JSON
{ "name": "Zeeba", "honks": 3, "loud": true, "friends": null }
\`\`\`

A language Shiki doesn't have, in the theme's colors:

\`\`\`goose
honk honk
\`\`\`

A fenced code block without one:

\`\`\`
plain text
  indented by two
\`\`\`

An indented code block:

    four spaces in
    and another line

Inline code with backticks in it: \`\` a \` backtick \`\`, and a long run of it: \`const result = await fetch(url).then((response) => response.json())\`.

## Tables

A table, its columns aligned left, centered and right by their delimiter row:

| Goose  |   Honks    |   Weight |
| :----- | :--------: | -------: |
| Zeeba  |     3      |  4.20 kg |
| Bonnie | **loud**   |   3.9 kg |
| Gus    | \`quiet()\` | 12.10 kg |

Inline markdown in its cells: _emphasis_, ~~strikethrough~~, a [link](https://example.com), a component, a pipe
escaped as \`\\|\`, and a row with a cell fewer than the others:

| What        | In a cell                         |
| ----------- | --------------------------------- |
| A component | <Goose />                         |
| A pipe      | one \\| two                         |
| Short row   |
| Long text   | A cell long enough to wrap onto another line, as a cell wraps once its table is as wide as the column |

A wide one, wider than the column, to see it scroll sideways:

| One | Two | Three | Four | Five | Six | Seven | Eight | Nine | Ten | Eleven | Twelve | Thirteen | Fourteen | Fifteen |
| --- | --- | ----- | ---- | ---- | --- | ----- | ----- | ---- | --- | ------ | ------ | -------- | -------- | ------- |
| \`const a = 1\` | \`const b = 2\` | \`const c = 3\` | \`const d = 4\` | \`const e = 5\` | \`const f = 6\` | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |

## Rules

Above a thematic break.

---

Between two.

***

Below them.

## Images

![A pink rectangle](data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='320'%20height='120'%3E%3Crect%20width='320'%20height='120'%20fill='%23ffd2d0'/%3E%3C/svg%3E "An image, with a title")

A wide one, wider than the column, to see it shrink:

![A wide pink rectangle](data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='2000'%20height='100'%3E%3Crect%20width='2000'%20height='100'%20fill='%23ff6660'/%3E%3C/svg%3E)

Inline, in a line of text: ![a dot](data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='12'%20height='12'%3E%3Ccircle%20cx='6'%20cy='6'%20r='6'%20fill='%23ff6660'/%3E%3C/svg%3E) between words.

## Everything inline at once

**Strong with _emphasis_ and \`code\` and a [link](https://example.com) inside**, _emphasis with **strong** inside_,
~~strikethrough with **strong** and \`code\`~~, and [a link with **strong** and \`code\`](https://example.com).

The last paragraph, which has no space below it.
`;
</script>

<Page label="Markdown">
  {#snippet accessories()}
    {#each themes as name (name)}
      <Button
        label={name}
        size="small"
        variant={name === highlight ? 'regular' : 'light'}
        onClick={() => {
          highlight = name;
        }}
      />
    {/each}
  {/snippet}
  <div class="markdown-page">
    <Markdown {source} {highlight} />
  </div>
</Page>

<style lang="scss">
  .markdown-page {
    width: 100%;
    max-width: 720px;
    margin: 0 auto;
    padding: 30px 20px;
    font-size: var(--tiny-font-size-medium);
    user-select: text;
  }
</style>
