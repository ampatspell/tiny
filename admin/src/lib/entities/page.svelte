<script lang="ts">
  import Placeholder from '#lib/placeholder.svelte';
  import { getEntity } from './entity.remote';
  import { entityFor } from './registry';
  import Single from './single/page.svelte';

  let { entity: name }: { entity: string } = $props();

  let entity = $derived(entityFor(await getEntity({ name })));
</script>

{#if entity.kind === 'list'}
  <Placeholder icon={entity.icon} label={entity.label} />
{:else}
  <Single entity={entity.name} />
{/if}
