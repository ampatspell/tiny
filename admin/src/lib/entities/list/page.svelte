<script lang="ts">
  import Content from '../content/page.svelte';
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
  let row = $derived(await getRow({ entity: entity.table, id }));
  let title = $derived((entity.kind === 'list' && entity.title?.(row)) || row.id);
</script>

<Content {entity} label={title} {row} />
