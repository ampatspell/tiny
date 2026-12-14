<script lang="ts">
  import List from '#lib/list/list.svelte';
  import { getter } from '#lib/utils/options.svelte.js';
  import { useResources } from '../context.svelte';
  import type { ListResource } from '../define';
  import { routeFor } from '../routes';
  import Header from './header.svelte';
  import Item from './item.svelte';

  let { resource }: { resource: ListResource } = $props();
  let route = $derived(routeFor(resource));

  let items = $derived(await resource.list.load());

  let list = $derived.by(() => {
    return new resource.list.model({
      resource,
      items: getter(() => items),
    });
  });

  useResources().list(() => list);
</script>

<List {route}>
  {#snippet header()}
    <Header {list} />
  {/snippet}
  {#each list.items as item (item.id)}
    <Item {list} {item} />
  {/each}
</List>
