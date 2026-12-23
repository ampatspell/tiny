<script lang="ts">
  import Header from '#lib/site/header.svelte';
  import type { Snippet } from 'svelte';

  // The site's own pages: not the admin, which is outside this group
  let { children }: { children: Snippet } = $props();
</script>

<Header />
{@render children()}
