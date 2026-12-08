<script lang="ts">
  import Page from '#lib/entities/list/page.svelte';
  import { page } from '$app/state';
</script>

<Page entity={page.params.entity!} id={page.params.id!} />
