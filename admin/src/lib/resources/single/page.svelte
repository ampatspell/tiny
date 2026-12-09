<script lang="ts">
  import Content from '../editor/page.svelte';
  import type { SingleResource } from '../define';
  import { resourceFor } from '../registry';

  let { resource: name }: { resource: string } = $props();

  // `page.svelte` renders this for a single resource only
  let resource = $derived(resourceFor(name) as SingleResource);
  let label = $derived(resource.label);
  let query = $derived(resource.edit.load());
</script>

<Content {resource} {label} {query} />
