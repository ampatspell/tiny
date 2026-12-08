<script lang="ts">
  import Page from '#lib/entities/page.svelte';
  import { page } from '$app/state';
</script>

<Page entity={page.params.entity!} />
