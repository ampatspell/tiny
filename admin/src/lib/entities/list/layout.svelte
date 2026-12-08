<script lang="ts">
  import Header from '#lib/header/header.svelte';
  import Title from '#lib/header/title.svelte';
  import List from '#lib/list/list.svelte';
  import { resolve } from '$app/paths';
  import type { ListEntity } from '../define';
  import { getRows } from '../entity.remote';
  import Item from './item.svelte';

  let { entity }: { entity: ListEntity } = $props();
</script>

<List route={resolve('/(nav)/[entity]', { entity: entity.table })}>
  {#snippet header()}
    <Header>
      <Title label={entity.label} />
    </Header>
  {/snippet}
  {#each await getRows(entity.table) as row (row.id)}
    <Item {entity} {row} />
  {/each}
</List>
