<script lang="ts">
  import type { ListEntity } from '#lib/entities/define.ts';
  import { entityFor } from '#lib/entities/registry.ts';
  import Header from '#lib/header/header.svelte';
  import Title from '#lib/header/title.svelte';
  import Item from '#lib/list/item/item.svelte';
  import Label from '#lib/list/item/label.svelte';
  import List from '#lib/list/list.svelte';
  import SplitView from '#lib/split-view.svelte';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import type { Snippet } from 'svelte';
  import { getEntity, getRows } from './entity.remote';

  let { children }: { children: Snippet } = $props();

  let entity = $derived(entityFor(await getEntity(page.params.entity!)));
</script>

{#snippet list(entity: ListEntity)}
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
{/snippet}

{#if entity.kind === 'list'}
  {@const listEntity = entity}
  <SplitView>
    {#snippet sidebar()}
      {@render list(listEntity)}
    {/snippet}
    {@render children()}
  </SplitView>
{:else}
  {@render children()}
{/if}
