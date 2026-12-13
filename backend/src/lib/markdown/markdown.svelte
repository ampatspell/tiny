<script lang="ts">
  import MarkdownError from './_error.svelte';
  import { loadMarkdown } from './parse';
  import Tree from './tree.svelte';

  // Markdown, rendered with the components of `src/tiny/markdown.ts`; parsed where it renders, the parser loaded first
  let { source }: { source: string } = $props();

  const markdown = await loadMarkdown();
  const result = $derived(markdown.parse(source));
</script>

{#if result.tree}
  <Tree tree={result.tree} />
{:else}
  <MarkdownError message={result.error} />
{/if}
