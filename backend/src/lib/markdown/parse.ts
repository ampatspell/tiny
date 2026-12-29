import type { Element, Nodes, Root } from 'hast';
import type { Code } from 'mdast';
import type {} from 'mdast-util-mdx-jsx';
import type { State } from 'mdast-util-to-hast';
import { themes } from '../_theme';
import { isTruthy } from '../utils/array';
import { optionsOf } from './_variants';
import type { MarkdownDefinition, MarkdownTheme } from './define';

/** How `parse` parses markdown. */
export type ParseOptions = {
  /** The variant it's in, one of `src/tiny/markdown.ts`'s. @default `default` */
  variant?: Tiny.MarkdownVariant;
  /** Whether it's for the admin, whose code is in the admin's themes, light and dark, whatever the variant's. */
  isBackend?: boolean;
};

/** A parsed markdown tree, for `tree.svelte`. */
export type MarkdownTree = Root;

/** What `parse` gives: the tree, or why there is none. */
export type MarkdownResult = { tree: MarkdownTree; error?: undefined } | { tree?: undefined; error: string };

/** The markdown parser `loadMarkdown()` resolves to. */
export type Markdown = {
  /**
   * Parses markdown into a tree for `tree.svelte`, its components (`<Goose />`) kept as they are. Its fenced code is
   * highlighted with the variant's theme, or a light and a dark one, as in the admin, and the tree renders in the
   * variant. Gives `error` instead when it can't, such as for a tag that isn't closed, a bare `<` before a letter, or a
   * variant that isn't defined. A link to a URL that could run a script, such as `javascript:…`, has no `href`.
   */
  parse: (source: string, options?: ParseOptions) => Promise<MarkdownResult>;
};

declare module 'hast' {
  interface RootData {
    /** The variant markdown was parsed in, which its tree renders in. */
    variant?: Tiny.MarkdownVariant;
  }
}

// An mdast node, as `unravel`, `strip` and `languages` walk it
type Tree = { type: string; value?: string; lang?: string | null; position?: unknown; children?: Tree[] };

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

// The languages of the fenced blocks, lowercased, `''` for one without; none without a block
const languages = (node: Tree): string[] => {
  if (node.type === 'code') {
    return [node.lang?.toLowerCase() ?? ''];
  }
  return node.children?.flatMap(languages) ?? [];
};

// A light one, then a dark one, or the only one the app's theme has: the admin's, and a variant's without one of its own.
// On an app's page they follow its `color-scheme`, so it's the light one unless the page sets that, or is in `tiny.svelte`
const defaultThemes: MarkdownTheme[] = [themes.light, themes.dark].filter(isTruthy).map(({ highlight }) => highlight);

// What highlights the tree's fenced blocks with `themes`, loaded first: nothing of Shiki loads without a block in the
// tree, or without `themes`. `undefined` if code is plain, as when highlighting fails to load: that never fails
// the parse, and a later one tries again
const highlighting = async (themes: MarkdownTheme[] | undefined, tree: Tree) => {
  const names = languages(tree);
  if (!themes || !names.length) {
    return undefined;
  }
  try {
    const { prepare } = await import('./_highlight');
    return await prepare(themes, names);
  } catch (error) {
    console.error('Markdown: the highlighter failed to load', error);
    return undefined;
  }
};

// A variant's themes, as `prepare` takes them; `undefined` for code left plain
const themesOf = (highlight: MarkdownDefinition['highlight']) => {
  if (highlight === false) {
    return undefined;
  }
  return highlight?.theme ? [highlight.theme] : defaultThemes;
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
    { gfmTable },
    { gfmTableFromMarkdown },
    { toHast, defaultHandlers },
  ] = await Promise.all([
    import('mdast-util-from-markdown'),
    import('micromark-extension-mdx-jsx'),
    import('mdast-util-mdx-jsx'),
    import('micromark-extension-gfm-strikethrough'),
    import('mdast-util-gfm-strikethrough'),
    import('micromark-extension-gfm-table'),
    import('mdast-util-gfm-table'),
    import('mdast-util-to-hast'),
  ]);

  // Components, GitHub's tables, and `~~strikethrough~~`: two tildes only, so prose such as `~5 to ~10` stays as it is.
  // No HTML: a line with `<div>…</div>` would be parsed as it, not as a component, and left out
  const options = {
    extensions: [
      mdxJsx(),
      gfmTable(),
      gfmStrikethrough({ singleTilde: false }),
      { disable: { null: ['htmlFlow', 'htmlText'] } },
    ],
    mdastExtensions: [mdxJsxFromMarkdown(), gfmTableFromMarkdown(), gfmStrikethroughFromMarkdown()],
  };

  const parse: Markdown['parse'] = async (source, { variant = 'default', isBackend = false } = {}) => {
    const { options: own, error } = optionsOf(variant);
    if (!own) {
      return { error };
    }
    const highlightThemes = isBackend ? defaultThemes : themesOf(own.highlight);
    try {
      const mdast = fromMarkdown(source, options);
      unravel(mdast);
      const highlighter = await highlighting(highlightThemes, mdast);
      // The default `pre > code`, its text the highlighted lines, and the theme's background and foreground on the `pre`
      const code = (state: State, node: Code) => {
        const pre = defaultHandlers.code(state, node) as Element;
        if (highlighter) {
          const { style, children } = highlighter(node.value, node.lang);
          pre.properties.style = style;
          (pre.children[0] as Element).children = children;
        }
        return pre;
      };
      const tree = toHast(mdast, {
        passThrough: ['mdxJsxFlowElement', 'mdxJsxTextElement'],
        handlers: { code },
      }) as Root;
      sanitize(tree);
      strip(tree);
      tree.data = { variant };
      return { tree };
    } catch (error) {
      return { error: describe(error) };
    }
  };

  return { parse };
};

let loading: ReturnType<typeof load> | undefined;

/**
 * Loads the markdown parser, once, on first use: in the browser, in a chunk of its own. Resolves to `{ parse }`, which is
 * async, as it loads what highlights code the first time it's needed.
 */
export const loadMarkdown = (): Promise<Markdown> => {
  loading ??= load();
  return loading;
};
