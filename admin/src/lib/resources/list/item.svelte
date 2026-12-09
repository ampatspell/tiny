<script lang="ts">
  import Item from '#lib/list/item/item.svelte';
  import Label from '#lib/list/item/label.svelte';
  import { page } from '$app/state';
  import type { ResourceItem, ListResource } from '../define';
  import { itemRouteFor } from '../routes';

  let { resource, item }: { resource: ListResource; item: ResourceItem } = $props();
  let id = $derived(page.params.id);
  let Component = $derived(resource.list.component);
  let route = $derived(itemRouteFor(resource, item.id));
  let isCurrent = $derived(id === item.id);
  let label = $derived(item.id);
</script>

<Item {route} {isCurrent}>
  {#if Component}
    <Component {item} />
  {:else}
    <Label {label} />
  {/if}
</Item>
