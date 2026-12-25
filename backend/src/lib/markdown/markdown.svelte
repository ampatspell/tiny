<script lang="ts">
  import MarkdownError from './_error.svelte';
  import { loadMarkdown } from './parse';
  import Tree from './tree.svelte';
  import { isBackend } from '../backend/_context';

  let {
    source,
    variant,
  }: {
    /** The markdown. It's parsed where it renders, and may use the components of its variant. */
    source: string;
    /** The variant it renders in, of `src/tiny/markdown.ts`: in the admin, only its components. @default `default` */
    variant?: Tiny.MarkdownVariant;
  } = $props();

  const inBackend = isBackend();
  const markdown = await loadMarkdown();
  const result = $derived(await markdown.parse(source, { variant, isBackend: inBackend }));
</script>

{#if result.tree}
  <Tree tree={result.tree} />
{:else}
  <MarkdownError message={result.error} />
{/if}
