<script lang="ts">
  import Layout from '#lib/resources/layout.svelte';
  import { page } from '$app/state';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
  let resource = $derived(page.params.resource!);
  let id = $derived(page.params.id);
</script>

<Layout {resource} {id}>
  {@render children()}
</Layout>
