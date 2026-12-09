<script lang="ts">
  import List from '#lib/list/list.svelte';
  import { resolveAdmin } from '#lib/paths.js';
  import type { ListEntity } from '../define';
  import Header from './header.svelte';
  import Item from './item.svelte';

  let { entity }: { entity: ListEntity } = $props();
</script>

<List route={resolveAdmin('/(nav)/[entity]', { entity: entity.name })}>
  {#snippet header()}
    <Header {entity} />
  {/snippet}
  {#each await entity.list.load() as item (item.id)}
    <Item {entity} {item} />
  {/each}
</List>
