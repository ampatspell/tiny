<script lang="ts">
  import { entityFor } from '#lib/entities/registry.ts';
  import Json from '#lib/json.svelte';
  import Page from '#lib/page/page.svelte';
  import Section from '#lib/page/section.svelte';
  import Placeholder from '#lib/placeholder.svelte';
  import { page } from '$app/state';
  import { getEntity, getSingle } from '#lib/entities/entity.remote.ts';

  let entity = $derived(entityFor(await getEntity(page.params.entity!)));
</script>

{#if entity.kind === 'list'}
  <Placeholder icon={entity.icon} label="Select a row" />
{:else}
  <Page label={entity.label}>
    <Section>
      <Json data={await getSingle(entity.table)} />
    </Section>
  </Page>
{/if}
