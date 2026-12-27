<script lang="ts">
  import Guard from './auth/guard/guard.svelte';
  import Fonts from './fonts.svelte';
  import type { Snippet } from 'svelte';
  import { setCurrentUser } from './auth/utils.svelte';
  import { getter } from './utils/options.svelte';
  import { getCurrentUser } from './auth/auth.remote';
  import { useBusy } from './busy.svelte';
  import { useHotReload } from './resources/defined/emails/hot-reload.svelte';
  import { useEventsIdentity } from './events/events.svelte';

  let { children }: { children: Snippet } = $props();

  let busy = useBusy();
  useHotReload();
  setCurrentUser({ busy, current: getter(() => current) });
  useEventsIdentity({ current: getter(() => current) });
  let current = $derived(await getCurrentUser());
</script>

<Fonts
  fonts={{
    families: {
      'Ubuntu Mono': { wght: [400, 700] },
    },
    display: 'swap',
  }}
/>

{#if current}
  <Guard>
    {@render children()}
  </Guard>
{/if}
