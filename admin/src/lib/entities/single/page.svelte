<script lang="ts">
  import Json from '#lib/json.svelte';
  import Page from '#lib/page/page.svelte';
  import Section from '#lib/page/section.svelte';
  import { getEntity, getSingle } from '../entity.remote';
  import { entityFor } from '../registry';

  let { entity: name }: { entity: string } = $props();

  let entity = $derived(entityFor(await getEntity(name)));
  // 404s unless the entity is a single
  let row = $derived(await getSingle(entity.table));
</script>

<Page label={entity.label}>
  <Section>
    <Json data={row} />
  </Section>
</Page>
