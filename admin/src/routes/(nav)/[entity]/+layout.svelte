<script lang="ts">
  import Layout from '#lib/entities/layout.svelte';
  import { page } from '$app/state';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

<Layout entity={page.params.entity!}>
  {@render children()}
</Layout>
