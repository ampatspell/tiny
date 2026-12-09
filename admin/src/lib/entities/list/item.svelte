<script lang="ts">
  import Item from '#lib/list/item/item.svelte';
  import Label from '#lib/list/item/label.svelte';
  import { resolveAdmin } from '#lib/paths.js';
  import { page } from '$app/state';
  import type { EntityRow, ListEntity } from '../define';

  let { entity, row }: { entity: ListEntity; row: EntityRow } = $props();
  let id = $derived(page.params.id);
</script>

<Item route={resolveAdmin('/(nav)/[entity]/[id]', { entity: entity.table, id: row.id })} isCurrent={id === row.id}>
  <Label label={entity.title?.(row) ?? row.id} description={row.id} />
</Item>
