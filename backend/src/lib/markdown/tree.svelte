<script lang="ts">
  import MarkdownError from './_error.svelte';
  import Node from './_node.svelte';
  import { optionsOf } from './_variants';
  import type { MarkdownTree } from './parse';
  import { isBackend } from '../backend/_context';

  let {
    tree,
  }: {
    /** What `parse` gave, such as on the server. It's rendered in the variant it was parsed in. */
    tree: MarkdownTree;
  } = $props();

  const inBackend = isBackend();
  let resolved = $derived(optionsOf(tree.data?.variant ?? 'default'));
</script>

<!-- In `.markdown`, for the app's styles, inside the variant's theme; in the admin always in `.tiny-markdown`, which neither
reaches -->
{#if resolved.options}
  {const { components, theme: Theme } = $derived(resolved.options)}
  {#snippet content()}
    <div class={inBackend ? 'tiny-markdown' : 'markdown'}><Node node={tree} {components} /></div>
  {/snippet}
  {#if Theme && !inBackend}
    <Theme>{@render content()}</Theme>
  {:else}
    {@render content()}
  {/if}
{:else}
  <MarkdownError message={resolved.error} />
{/if}
