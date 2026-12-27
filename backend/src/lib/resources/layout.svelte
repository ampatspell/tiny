<script lang="ts">
  import type { Snippet } from 'svelte';
  import { resourceFor } from './registry';
  import SplitView from './list/split-view.svelte';

  let {
    resource: name,
    id,
    children,
  }: {
    resource: string;
    /** The item chosen from the list, if any. */
    id: string | undefined;
    children: Snippet;
  } = $props();

  let resource = $derived(resourceFor(name));

  // Nothing chosen yet: on a narrow screen the list takes the placeholder's place
  let isSidebarPinned = $derived(id === undefined);
</script>

{#if resource.kind === 'list'}
  <SplitView {resource} {isSidebarPinned}>
    {@render children()}
  </SplitView>
{:else}
  {@render children()}
{/if}
