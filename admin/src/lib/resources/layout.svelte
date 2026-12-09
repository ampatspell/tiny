<script lang="ts">
  import SplitView from '#lib/split-view.svelte';
  import type { Snippet } from 'svelte';
  import { resourceFor } from './registry';
  import { getResource } from './resource.remote';
  import List from './list/layout.svelte';

  let {
    resource: name,
    children,
  }: {
    resource: string;
    children: Snippet;
  } = $props();

  let resource = $derived(resourceFor(await getResource({ name })));
</script>

{#if resource.kind === 'list'}
  {@const listResource = resource}
  <SplitView>
    {#snippet sidebar()}
      <List resource={listResource} />
    {/snippet}
    {@render children()}
  </SplitView>
{:else}
  {@render children()}
{/if}
