<script lang="ts">
  import SplitView from '#lib/split-view.svelte';
  import type { Snippet } from 'svelte';
  import { entityFor } from './registry';
  import { getEntity } from './entity.remote';
  import List from './list/layout.svelte';

  let {
    entity: name,
    children,
  }: {
    entity: string;
    children: Snippet;
  } = $props();

  let entity = $derived(entityFor(await getEntity({ name })));
</script>

{#if entity.kind === 'list'}
  {@const listEntity = entity}
  <SplitView>
    {#snippet sidebar()}
      <List entity={listEntity} />
    {/snippet}
    {@render children()}
  </SplitView>
{:else}
  {@render children()}
{/if}
