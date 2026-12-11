<script lang="ts">
  import SplitView from '#lib/split-view.svelte';
  import type { Snippet } from 'svelte';
  import { resourceFor } from './registry';
  import List from './list/layout.svelte';
  import Register from './register.svelte';

  let {
    resource: name,
    children,
  }: {
    resource: string;
    children: Snippet;
  } = $props();

  let resource = $derived(resourceFor(name));
</script>

<Register model={resource} />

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
