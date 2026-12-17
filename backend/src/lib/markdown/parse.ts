import type { Nodes, Root } from 'hast';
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

// The schemes a URL may have, by the attribute it's in: none that run a script, as `javascript:` does
const schemes: Record<string, string[]> = {
  href: ['http', 'https', 'mailto', 'tel'],
  src: ['http', 'https', 'data'],
};

// Whether a URL is relative, which has no `:` before its first `/`, `?` or `#`, or its scheme is one of `allowed`. The
// whitespace and control characters browsers ignore in a scheme are percent-encoded by now, so they can't hide one
const isSafe = (url: string, allowed: string[]) => {
  const scheme = /^([^/?#:]*):/.exec(url)?.[1];
  return scheme === undefined || allowed.includes(scheme.toLowerCase());
};

// Leaves out the links' and images' URLs that aren't safe: the link's text stays
const sanitize = (node: Nodes) => {
  if (node.type === 'element') {
    for (const [key, allowed] of Object.entries(schemes)) {
      const url = node.properties[key];
      if (url !== undefined && !isSafe(String(url), allowed)) {
        delete node.properties[key];
      }
    }
  }
  if ('children' in node) {
    node.children.forEach(sanitize);
  }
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
   * when it can't, such as for a tag that isn't closed or a bare `<` before a letter. A link to a URL that could run a
   * script, such as `javascript:…`, has no `href`.
   */
  const parse = (source: string) => {
    try {
      const mdast = fromMarkdown(source, options);
      unravel(mdast);
      const tree = toHast(mdast, { passThrough: ['mdxJsxFlowElement', 'mdxJsxTextElement'] }) as Root;
      sanitize(tree);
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
