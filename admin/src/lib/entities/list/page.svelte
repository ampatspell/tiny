<script lang="ts">
  import Json from '#lib/json.svelte';
  import Page from '#lib/page/page.svelte';
  import Section from '#lib/page/section.svelte';
  import { getEntity, getRow } from '../entity.remote';
  import { entityFor } from '../registry';

  let {
    entity: name,
    id,
  }: {
    entity: string;
    id: string;
  } = $props();

  let entity = $derived(entityFor(await getEntity(name)));
  // 404s unless the entity is a list with this row
  let row = $derived(await getRow({ entity: entity.table, id }));
  let title = $derived((entity.kind === 'list' && entity.title?.(row)) || row.id);
</script>

<Page label={title}>
  <Section>
    <Json data={row} />
  </Section>
</Page>
