<script lang="ts">
  import Guard from './auth/guard/guard.svelte';
  import { defaultValidate, type ValidateFunction } from './validate';
  import { validate as appValidate } from 'virtual:tiny/validate';
  import Fonts from './fonts.svelte';
  import type { Snippet } from 'svelte';
  import { useBroadcastChannel } from './broadcast.svelte';

  let { children }: { children: Snippet } = $props();

  // Who may see which pages: the app's `src/tiny/validate.ts`, or the backend's for admins and the app's for anyone
  let validate = (appValidate ?? defaultValidate) as ValidateFunction;

  // Refreshes when the backend saves, in another tab
  useBroadcastChannel();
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
