<script lang="ts">
  import Content from '../editor/page.svelte';
  import type { ListResource } from '../define';
  import { getResource } from '../resource.remote';
  import { resourceFor } from '../registry';

  let {
    resource: name,
    id,
  }: {
    resource: string;
    id: string;
  } = $props();

  // The server checked it is a list resource
  let resource = $derived(resourceFor(await getResource({ name, kind: 'list' })) as ListResource);
  let query = $derived(resource.edit.load(id));
</script>

<Content {resource} label={id} {query} />
