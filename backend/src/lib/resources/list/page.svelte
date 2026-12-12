<script lang="ts">
  import Page from '../editor/page.svelte';
  import type { ListResource } from '../define';
  import { resourceFor } from '../registry';

  let {
    resource: name,
    id,
  }: {
    resource: string;
    id: string;
  } = $props();

  // The route's load checked it is a list resource
  let resource = $derived(resourceFor(name) as ListResource);
  let query = $derived(resource.edit.load(id));
</script>

<Page {resource} {query} />
