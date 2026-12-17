import type { Root } from 'hast';
import type {} from 'mdast-util-mdx-jsx';

// An mdast node, as `unravel` and `strip` walk it
type Tree = { type: string; value?: string; position?: unknown; children?: Tree[] };

const isWhitespace = (node: Tree) => {
  return node.type === 'text' && !node.value?.trim();
};

// A paragraph of only components, such as a line with `<Note>…</Note>`, becomes those components, as MDX does: a
// block component in a `<p>` is invalid HTML, which the browser takes apart
const unravel = (node: Tree) => {
  if (!node.children) {
    return;
  }
  node.children = node.children.flatMap((child) => {
    const children = child.children ?? [];
    const isComponents =
      child.type === 'paragraph' &&
      children.some((node) => node.type === 'mdxJsxTextElement') &&
      children.every((node) => node.type === 'mdxJsxTextElement' || isWhitespace(node));
    if (isComponents) {
      return children.filter((node) => !isWhitespace(node)).map((node) => ({ ...node, type: 'mdxJsxFlowElement' }));
    }
    return [child];
  });
  node.children.forEach(unravel);
};

// Without positions, so a tree sent from the server is smaller
const strip = (node: Tree) => {
  delete node.position;
  node.children?.forEach(strip);
};

// Where a parse error is, and why
const describe = (error: unknown) => {
  if (!(error instanceof Error)) {
    throw error;
  }
  const { line, column } = error as { line?: number; column?: number };
  if (line === undefined) {
    return error.message;
  }
  return `${line}:${column}: ${error.message}`;
};

const load = async () => {
  const [
    { fromMarkdown },
    { mdxJsx },
    { mdxJsxFromMarkdown },
    { gfmStrikethrough },
    { gfmStrikethroughFromMarkdown },
    { toHast },
  ] = await Promise.all([
    import('mdast-util-from-markdown'),
    import('micromark-extension-mdx-jsx'),
    import('mdast-util-mdx-jsx'),
    import('micromark-extension-gfm-strikethrough'),
    import('mdast-util-gfm-strikethrough'),
    import('mdast-util-to-hast'),
  ]);

  // Components, and `~~strikethrough~~`: two tildes only, so prose such as `~5 to ~10` stays as it is. No HTML: a line
  // with `<div>…</div>` would be parsed as it, not as a component, and left out
  const options = {
    extensions: [mdxJsx(), gfmStrikethrough({ singleTilde: false }), { disable: { null: ['htmlFlow', 'htmlText'] } }],
    mdastExtensions: [mdxJsxFromMarkdown(), gfmStrikethroughFromMarkdown()],
  };

  /**
   * Parses markdown into a tree for `tree.svelte`, its components (`<Goose />`) kept as they are. Gives `error` instead
   * when it can't, such as for a tag that isn't closed or a bare `<` before a letter.
   */
  const parse = (source: string) => {
    try {
      const mdast = fromMarkdown(source, options);
      unravel(mdast);
      const tree = toHast(mdast, { passThrough: ['mdxJsxFlowElement', 'mdxJsxTextElement'] }) as Root;
      strip(tree);
      return { tree };
    } catch (error) {
      return { error: describe(error) };
    }
  };

  return { parse };
};

let loading: ReturnType<typeof load> | undefined;

/**
 * Loads the markdown parser, once, on first use: in the browser, in a chunk of its own. Resolves to `{ parse }`, which
 * is synchronous.
 */
export const loadMarkdown = () => {
  loading ??= load();
  return loading;
};

/** The markdown parser `loadMarkdown()` resolves to. */
export type Markdown = Awaited<ReturnType<typeof loadMarkdown>>;

/** What `parse` gives: the tree, or why there is none. */
export type MarkdownResult = ReturnType<Markdown['parse']>;

/** A parsed markdown tree, for `tree.svelte`. */
export type MarkdownTree = Root;
