<script lang="ts">
  import { getApiLinks } from '#lib/api/links.js';
  import Section from '#lib/site/section.svelte';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

<Section label="modules" groups={getApiLinks()}>
  {@render children()}
</Section>
