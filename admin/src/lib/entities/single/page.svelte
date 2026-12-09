<script lang="ts">
  import Content from '../editor/page.svelte';
  import type { SingleEntity } from '../define';
  import { getEntity } from '../entity.remote';
  import { entityFor } from '../registry';

  let { entity: name }: { entity: string } = $props();

  // The server checked it is a single entity
  let entity = $derived(entityFor(await getEntity({ name, kind: 'single' })) as SingleEntity);
  let query = $derived(entity.edit.load());
</script>

<Content {entity} label={entity.label} {query} />
