<script lang="ts">
  import Item from '#lib/list/item/item.svelte';
  import Label from '#lib/list/item/label.svelte';
  import { page } from '$app/state';
  import type { ResourceItem, ListResource } from '../define';
  import { itemRouteFor } from '../routes';

  let { resource, item }: { resource: ListResource; item: ResourceItem } = $props();
  let id = $derived(page.params.id);
  let route = $derived(itemRouteFor(resource, item.id));
  let isCurrent = $derived(id === item.id);
  let option = $derived(resource.list.item);
  let Component = $derived(option?.component);
  let label = $derived.by(() => {
    if (option?.fn) {
      return option.fn(item);
    }
    return { label: item.id };
  });
</script>

<Item {route} {isCurrent}>
  {#if Component}
    <Component {item} />
  {:else}
    <Label label={label.label} description={label.description} />
  {/if}
</Item>
