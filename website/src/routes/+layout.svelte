<script lang="ts">
  import '#lib/global.scss';
  import '#lib/markdown.scss';
  import Tiny from '@ampatspell/tiny/tiny.svelte';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

<!-- The site looks as the admin does, whose own `Tiny` only renders its children in this one, and disables zoom there -->
<Tiny isZoomDisabled={false}>
  {@render children()}
</Tiny>
