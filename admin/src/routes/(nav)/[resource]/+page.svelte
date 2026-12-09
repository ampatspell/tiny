<script lang="ts">
  import Page from '#lib/resources/page.svelte';
  import { page } from '$app/state';
</script>

<Page resource={page.params.resource!} />
