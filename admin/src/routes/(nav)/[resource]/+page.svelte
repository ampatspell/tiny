<script lang="ts">
  import Page from '#lib/resources/page.svelte';
  import { page } from '$app/state';

  let resource = $derived(page.params.resource!);
</script>

<Page {resource} />
