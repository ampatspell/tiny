<script lang="ts">
  import MarkdownError from './_error.svelte';
  import { loadMarkdown } from './parse';
  import Tree from './tree.svelte';
  import { isBackend } from '../backend/_context';

  // Markdown, rendered with the components of `src/tiny/markdown.ts`; parsed where it renders, the parser loaded first.
  // In `variant`: `backend` in the admin without one, `default` elsewhere
  let { source, variant }: { source: string; variant?: Tiny.MarkdownVariant } = $props();

  const fallback = isBackend() ? 'backend' : 'default';
  const markdown = await loadMarkdown();
  const result = $derived(await markdown.parse(source, { variant: variant ?? fallback }));
</script>

{#if result.tree}
  <Tree tree={result.tree} />
{:else}
  <MarkdownError message={result.error} />
{/if}
