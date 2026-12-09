<script lang="ts">
  import List from '#lib/list/list.svelte';
  import { resolveAdmin } from '#lib/paths.js';
  import type { ListEntity } from '../define';
  import { getRows } from '../entity.remote';
  import Header from './header.svelte';
  import Item from './item.svelte';

  let { entity }: { entity: ListEntity } = $props();
</script>

<List route={resolveAdmin('/(nav)/[entity]', { entity: entity.table })}>
  {#snippet header()}
    <Header {entity} />
  {/snippet}
  {#each await getRows(entity.table) as row (row.id)}
    <Item {entity} {row} />
  {/each}
</List>
