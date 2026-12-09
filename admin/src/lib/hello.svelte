<script lang="ts">
  import Fonts from './fonts.svelte';
  import './hello.scss';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

<Fonts
  fonts={{
    families: {
      'Ubuntu Mono': { wght: [400, 700] },
    },
    display: 'swap',
  }}
/>

{@render children()}
