<script lang="ts">
  import Placeholder from '#lib/placeholder.svelte';
  import { getResource } from './resource.remote';
  import { resourceFor } from './registry';
  import Single from './single/page.svelte';

  let { resource: name }: { resource: string } = $props();

  let resource = $derived(resourceFor(await getResource({ name })));
</script>

{#if resource.kind === 'list'}
  <Placeholder icon={resource.icon} label={resource.label} />
{:else}
  <Single resource={resource.name} />
{/if}
