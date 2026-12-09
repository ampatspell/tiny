<script lang="ts">
  import { setTiny } from './context.svelte';
  import Fonts from './fonts.svelte';
  import './hello.scss';
  import type { Snippet } from 'svelte';
  import type { Any } from './utils/utils';

  let { children }: { children: Snippet } = $props();

  setTiny({} as Any);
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
