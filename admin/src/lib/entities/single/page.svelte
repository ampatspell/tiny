<script lang="ts">
  import Content from '../content/page.svelte';
  import { getEntity, getSingle } from '../entity.remote';
  import { entityFor } from '../registry';

  let { entity: name }: { entity: string } = $props();

  let entity = $derived(entityFor(await getEntity(name)));
  let row = $derived(await getSingle(entity.table));
</script>

<Content {entity} label={entity.label} {row} />
