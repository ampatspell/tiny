<script lang="ts">
  import Item from '#lib/list/item/item.svelte';
  import Label from '#lib/list/item/label.svelte';
  import { page } from '$app/state';
  import type { AnyResourceList, ResourceItem } from '../define';
  import { itemRouteFor } from '../routes';

  let { list, item }: { list: AnyResourceList; item: ResourceItem } = $props();
  let id = $derived(page.params.id);
  let route = $derived(itemRouteFor(list.resource, item.id));
  let isCurrent = $derived(id === item.id);
  let Component = $derived(list.component);
  let label = $derived(list.label?.(item) ?? { label: item.id });
</script>

<Item {route} {isCurrent}>
  {#if Component}
    <Component {list} {item} />
  {:else}
    <Label label={label.label} description={label.description} />
  {/if}
</Item>
