<script lang="ts">
  import Header from '#lib/header/header.svelte';
  import Title from '#lib/header/title.svelte';
  import Item from '#lib/list/item/item.svelte';
  import Label from '#lib/list/item/label.svelte';
  import List from '#lib/list/list.svelte';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import type { ListEntity } from '../define';
  import { getRows } from '../entity.remote';

  let { entity }: { entity: ListEntity } = $props();
</script>

<List route={resolve('/(nav)/[entity]', { entity: entity.table })}>
  {#snippet header()}
    <Header>
      <Title label={entity.label} />
    </Header>
  {/snippet}
  {#each await getRows(entity.table) as row (row.id)}
    <Item
      route={resolve('/(nav)/[entity]/[id]', { entity: entity.table, id: row.id })}
      isCurrent={page.params.id === row.id}
    >
      <Label label={entity.title?.(row) ?? row.id} description={row.id} />
    </Item>
  {/each}
</List>
