<script lang="ts">
  import { entityFor } from '#lib/entities/registry.ts';
  import Json from '#lib/json.svelte';
  import Page from '#lib/page/page.svelte';
  import Section from '#lib/page/section.svelte';
  import { page } from '$app/state';
  import { getEntity, getRow } from '#lib/entities/entity.remote.ts';

  let entity = $derived(entityFor(await getEntity(page.params.entity!)));
  // 404s unless the entity is a list with this row
  let row = $derived(await getRow({ entity: entity.table, id: page.params.id! }));
  let title = $derived((entity.kind === 'list' && entity.title?.(row)) || row.id);
</script>

<Page label={title}>
  <Section>
    <Json data={row} />
  </Section>
</Page>
