<script lang="ts">
  import Page from '#lib/resources/list/page.svelte';
  import { page } from '$app/state';

  let resource = $derived(page.params.resource!);
  let id = $derived(page.params.id!);
</script>

<Page {resource} {id} />
