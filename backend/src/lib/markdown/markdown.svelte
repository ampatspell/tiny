<script lang="ts">
  import MarkdownError from './_error.svelte';
  import { loadMarkdown } from './parse';
  import Tree from './tree.svelte';
  import { isBackend } from '../backend/_context';

  // Markdown, rendered with the components of `src/tiny/markdown.ts`; parsed where it renders, the parser loaded first.
  // Its code highlighted with the theme named `highlight`: without one, `backend` in the admin, `default` elsewhere
  let { source, highlight }: { source: string; highlight?: Tiny.MarkdownHighlight } = $props();

  const fallback = isBackend() ? 'backend' : 'default';
  const markdown = await loadMarkdown();
  const result = $derived(await markdown.parse(source, { highlight: highlight ?? fallback }));
</script>

{#if result.tree}
  <Tree tree={result.tree} />
{:else}
  <MarkdownError message={result.error} />
{/if}
