<script lang="ts">
  import List from '#lib/list/list.svelte';
  import { resolveAdmin } from '#lib/paths.js';
  import type { ListResource } from '../define';
  import Header from './header.svelte';
  import Item from './item.svelte';

  let { resource }: { resource: ListResource } = $props();
</script>

<List route={resolveAdmin('/(nav)/[resource]', { resource: resource.name })}>
  {#snippet header()}
    <Header {resource} />
  {/snippet}
  {#each await resource.list.load() as item (item.id)}
    <Item {resource} {item} />
  {/each}
</List>
