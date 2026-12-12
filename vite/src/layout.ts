/**
 * Wraps a root `+layout.svelte`'s markup in a component, at the source level:
 *
 *   <script>…</script>             <script>import Wrapper from '…';…</script>
 *   <svelte:head>…</svelte:head>   <svelte:head>…</svelte:head>
 *   <nav>…</nav>               →   <Wrapper><nav>…</nav>
 *   {@render children()}           {@render children()}</Wrapper>
 *
 * Some nodes must stay at the top level of a component: `<svelte:head>`,
 * `<svelte:window>` and the like, and `{#snippet}`s (the script may reference them).
 * Those are moved out in front of the wrapper.
 */
import dedent from 'dedent';
import MagicString from 'magic-string';
import { parse } from 'svelte/compiler';

type Node = { type: string; start: number; end: number; data?: string };

/** Node types that can't go inside a component. */
const TOP_LEVEL_ONLY = new Set(['SvelteHead', 'SvelteWindow', 'SvelteBody', 'SvelteDocument', 'SnippetBlock']);

/** The wrapper's local name: unlikely to clash with the layout's own, uppercase to be a component. */
const WRAPPER = 'TinyLayoutWrapper__';

export const wrapLayout = (code: string, filename: string, wrapperModule: string) => {
  const ast = parseMarkup(code, filename);
  const s = new MagicString(code);

  if (!wrapMarkup(s, ast.fragment.nodes as Node[])) {
    return;
  }
  addImport(s, code, ast.instance, `import ${WRAPPER} from ${JSON.stringify(wrapperModule)};`);

  return {
    code: s.toString(),
    map: s.generateMap({ hires: true, source: filename, includeContent: true }),
  };
};

/**
 * Parses the component. Only its markup and script tags matter here, so `<style>`
 * contents are blanked out first (offsets kept): they may be SCSS, which the parser
 * can't read.
 */
const parseMarkup = (code: string, filename: string) => {
  const blankStyles = code.replace(
    /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/g,
    (_, open: string, css: string, close: string) => open + css.replace(/[^\n]/g, ' ') + close,
  );
  return parse(blankStyles, { modern: true, filename });
};

/** Wraps the top-level nodes in the wrapper. Returns false if there is nothing to wrap. */
const wrapMarkup = (s: MagicString, nodes: Node[]) => {
  const isBlank = (node: Node) => {
    return node.type === 'Text' && !node.data?.trim();
  };
  const content = nodes.filter((node) => !TOP_LEVEL_ONLY.has(node.type) && !isBlank(node));
  if (!content.length) {
    return false;
  }

  const start = content[0].start;
  const end = content[content.length - 1].end;

  // Top-level-only nodes between the first and last wrapped node go in front of the wrapper.
  for (const node of nodes) {
    const inside = node.start > start && node.end < end;
    if (inside && TOP_LEVEL_ONLY.has(node.type)) {
      s.move(node.start, node.end, start);
    }
  }

  s.prependRight(start, `<${WRAPPER}>`);
  s.appendLeft(end, `</${WRAPPER}>`);
  return true;
};

/** Adds the import to the instance `<script>`, or adds such a script. */
const addImport = (s: MagicString, code: string, instance: { start: number } | null, line: string) => {
  if (instance) {
    const afterOpeningTag = code.indexOf('>', instance.start) + 1;
    s.appendLeft(afterOpeningTag, `\n  ${line}`);
  } else {
    const script = dedent`
      <script>
        ${line}
      </script>
    `;
    s.prepend(`${script}\n\n`);
  }
};
