<script lang="ts">
  import { getEntity } from '#lib/entities/entity.remote.ts';
  import { entityFor } from '#lib/entities/registry.ts';
  import Single from '#lib/entities/single/page.svelte';
  import Placeholder from '#lib/placeholder.svelte';
  import { page } from '$app/state';

  let entity = $derived(entityFor(await getEntity(page.params.entity!)));
</script>

{#if entity.kind === 'list'}
  <Placeholder icon={entity.icon} label={entity.label} />
{:else}
  <Single entity={entity.table} />
{/if}
