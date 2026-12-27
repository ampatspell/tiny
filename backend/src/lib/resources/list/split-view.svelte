<script lang="ts">
  import SplitView from '#lib/split-view.svelte';
  import type { Snippet } from 'svelte';
  import type { ListResource } from '../define';
  import Layout from './layout.svelte';

  let {
    resource,
    isSidebarPinned,
    children,
  }: {
    resource: ListResource;
    isSidebarPinned: boolean;
    children: Snippet;
  } = $props();
</script>

<SplitView {isSidebarPinned}>
  {#snippet sidebar()}
    <Layout {resource} />
  {/snippet}
  {@render children()}
</SplitView>
