<script lang="ts">
  import Item from '#lib/list/item/item.svelte';
  import Label from '#lib/list/item/label.svelte';
  import { resolveAdmin } from '#lib/paths.js';
  import { page } from '$app/state';
  import type { ResourceItem, ListResource } from '../define';

  let { resource, item }: { resource: ListResource; item: ResourceItem } = $props();
  let id = $derived(page.params.id);
  let Component = $derived(resource.list.component);
</script>

<Item
  route={resolveAdmin('/(nav)/[resource]/[id]', { resource: resource.name, id: item.id })}
  isCurrent={id === item.id}
>
  {#if Component}
    <Component {item} />
  {:else}
    <Label label={item.id} />
  {/if}
</Item>
