<script lang="ts">
  import '@ampatspell/tiny/reset.scss';
  import '#lib/global.scss';
  import '#lib/markdown.scss';
  import Fonts from '@ampatspell/tiny/fonts.svelte';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

<Fonts
  fonts={{
    families: {
      Raleway: { wght: [400, 600, 700] },
    },
  }}
/>

{@render children()}
