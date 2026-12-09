<script lang="ts">
  import Layout from '#lib/resources/layout.svelte';
  import { page } from '$app/state';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

<Layout resource={page.params.resource!}>
  {@render children()}
</Layout>
