<script lang="ts">
  import Markdown from '@ampatspell/tiny/markdown/markdown.svelte';
  import Page from '@ampatspell/tiny/page/page.svelte';

  // Everything markdown renders, to see `@ampatspell/tiny/markdown/markdown.scss` style it in the admin: CommonMark,
  // and `~~strikethrough~~`, with no components. In this template literal a backtick is \`, and markdown's
  // backslash \\.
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

A fenced code block, with a language:

\`\`\`ts
const greet = (name: string) => {
  // A comment, and a line long enough to scroll sideways rather than wrap, as code doesn't wrap: lorem ipsum dolor sit amet
  return \`Hello, \${name}!\`;
};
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
  <div class="markdown-page">
    <Markdown {source} />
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
