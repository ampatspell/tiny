<script lang="ts">
  import Guard from './auth/guard/guard.svelte';
  import { validatePrefix } from './auth/guard/validate.svelte';
  import Fonts from './fonts.svelte';
  import { backendBase } from './paths';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();

  // The backend's pages, under its base (all of them when standalone), are for admins; the app's own are for anyone
  let validate = validatePrefix({ prefix: backendBase, roles: ['admin'] });
</script>

<Fonts
  fonts={{
    families: {
      'Ubuntu Mono': { wght: [400, 700] },
    },
    display: 'swap',
  }}
/>

<Guard {validate}>
  {@render children()}
</Guard>
