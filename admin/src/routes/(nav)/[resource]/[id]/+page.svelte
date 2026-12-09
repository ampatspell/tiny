<script lang="ts">
  import Page from '#lib/resources/list/page.svelte';
  import { page } from '$app/state';
</script>

<Page resource={page.params.resource!} id={page.params.id!} />
