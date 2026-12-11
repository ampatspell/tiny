<script lang="ts">
  import List from '#lib/list/list.svelte';
  import { useResources } from '../context.svelte';
  import type { ListResource } from '../define';
  import { routeFor } from '../routes';
  import Header from './header.svelte';
  import Item from './item.svelte';

  let { resource }: { resource: ListResource } = $props();
  let route = $derived(routeFor(resource));

  useResources().resource(() => resource);
</script>

<List {route}>
  {#snippet header()}
    <Header {resource} />
  {/snippet}
  {#each await resource.list.load() as item (item.id)}
    <Item {resource} {item} />
  {/each}
</List>
