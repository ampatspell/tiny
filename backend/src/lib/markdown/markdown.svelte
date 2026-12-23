<script lang="ts">
  import MarkdownError from './_error.svelte';
  import { loadMarkdown } from './parse';
  import Tree from './tree.svelte';
  import { isBackend } from '../backend/_context';

  let {
    source,
    highlight,
  }: {
    /** The markdown. It's parsed where it renders, and may use the components of `src/tiny/markdown.ts`. */
    source: string;
    /** The theme its code is highlighted with. @default `backend` in the admin, `default` elsewhere */
    highlight?: Tiny.MarkdownHighlight;
  } = $props();

  const fallback = isBackend() ? 'backend' : 'default';
  const markdown = await loadMarkdown();
  const result = $derived(await markdown.parse(source, { highlight: highlight ?? fallback }));
</script>

{#if result.tree}
  <Tree tree={result.tree} />
{:else}
  <MarkdownError message={result.error} />
{/if}
