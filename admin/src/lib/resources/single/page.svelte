<script lang="ts">
  import Content from '../editor/page.svelte';
  import type { SingleResource } from '../define';
  import { getResource } from '../resource.remote';
  import { resourceFor } from '../registry';

  let { resource: name }: { resource: string } = $props();

  // The server checked it is a single resource
  let resource = $derived(resourceFor(await getResource({ name, kind: 'single' })) as SingleResource);
  let label = $derived(resource.label);
  let query = $derived(resource.edit.load());
</script>

<Content {resource} {label} {query} />
