<script lang="ts">
  import SplitView from '#lib/split-view.svelte';
  import type { Snippet } from 'svelte';
  import type { ListResource } from '../define';
  import Layout from './layout.svelte';

  let {
    resource,
    children,
  }: {
    resource: ListResource;
    children: Snippet;
  } = $props();
</script>

<SplitView>
  {#snippet sidebar()}
    <Layout {resource} />
  {/snippet}
  {@render children()}
</SplitView>
