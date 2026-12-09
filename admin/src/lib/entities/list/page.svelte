<script lang="ts">
  import Content from '../editor/page.svelte';
  import type { ListEntity } from '../define';
  import { getEntity } from '../entity.remote';
  import { entityFor } from '../registry';

  let {
    entity: name,
    id,
  }: {
    entity: string;
    id: string;
  } = $props();

  // The server checked it is a list entity
  let entity = $derived(entityFor(await getEntity({ name, kind: 'list' })) as ListEntity);
  let data = $derived(await entity.edit.load(id));
</script>

<Content {entity} label={id} {data} />
