<script lang="ts">
  import { getDocsLinks } from '#lib/docs/links.js';
  import Section from '#lib/site/section.svelte';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

<Section label="docs" groups={getDocsLinks()}>
  {@render children()}
</Section>
