<script lang="ts">
  import { useSidebar } from '#lib/sidebar/context.svelte.js';
  import SplitView from '#lib/split-view.svelte';
  import { getter } from '#lib/utils/options.js';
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

  let model = useSidebar({
    name: 'list',
    label: 'list',
    side: 'left',
    isPinned: getter(() => isSidebarPinned),
  });
</script>

<SplitView {model}>
  {#snippet sidebar()}
    <Layout {resource} />
  {/snippet}
  {@render children()}
</SplitView>
