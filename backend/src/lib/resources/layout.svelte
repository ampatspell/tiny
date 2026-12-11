<script lang="ts">
  import type { Snippet } from 'svelte';
  import { resourceFor } from './registry';
  import SplitView from './list/split-view.svelte';

  let {
    resource: name,
    children,
  }: {
    resource: string;
    children: Snippet;
  } = $props();

  let resource = $derived(resourceFor(name));
</script>

{#if resource.kind === 'list'}
  <SplitView {resource}>
    {@render children()}
  </SplitView>
{:else}
  {@render children()}
{/if}
