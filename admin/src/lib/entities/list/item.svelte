<script lang="ts">
  import Item from '#lib/list/item/item.svelte';
  import Label from '#lib/list/item/label.svelte';
  import { resolveAdmin } from '#lib/paths.js';
  import { page } from '$app/state';
  import type { EntityItem, ListEntity } from '../define';

  let { entity, item }: { entity: ListEntity; item: EntityItem } = $props();
  let id = $derived(page.params.id);
  let Component = $derived(entity.list.component);
</script>

<Item route={resolveAdmin('/(nav)/[entity]/[id]', { entity: entity.name, id: item.id })} isCurrent={id === item.id}>
  {#if Component}
    <Component {item} />
  {:else}
    <Label label={item.id} />
  {/if}
</Item>
