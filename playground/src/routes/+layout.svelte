<script lang="ts">
  import '@tiny/backend/reset.scss';
  import '#lib/global.scss';
  import Fonts from '@tiny/backend/fonts.svelte';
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
