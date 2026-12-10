<script lang="ts">
  import '@ampatspell/tiny-backend/reset.scss';
  import '#lib/global.scss';
  import Fonts from '@ampatspell/tiny-backend/fonts.svelte';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

<Fonts
  fonts={{
    families: {
      Raleway: {},
    },
  }}
/>

{@render children()}
