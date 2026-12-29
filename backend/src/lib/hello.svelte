<script lang="ts">
  import { browser } from '$app/env';
  import Guard from './auth/guard/guard.svelte';
  import Fonts from './fonts.svelte';
  import type { Snippet } from 'svelte';
  import { setCurrentUser } from './auth/utils.svelte';
  import { getter } from './utils/options';
  import { getCurrentUser } from './auth/auth.remote';
  import { getPickedColorScheme } from './color-scheme.remote';
  import { setColorScheme } from './color-scheme.svelte.ts';
  import { useBusy } from './busy.svelte';
  import { useHotReload } from './resources/defined/emails/hot-reload.svelte';
  import { useEventsIdentity } from './events/events.svelte';
  import { themeFonts, themeStyles } from './_theme';

  let { children }: { children: Snippet } = $props();

  let busy = useBusy();
  useHotReload();
  setCurrentUser({ busy, current: getter(() => current) });
  useEventsIdentity({ current: getter(() => current) });
  setColorScheme({ picked: getter(() => picked) });
  // Only the server asks: the browser reads the cookie itself
  let picked = $derived(browser ? undefined : await getPickedColorScheme());
  let current = $derived(await getCurrentUser());
</script>

<!-- tiny's design tokens. Not a `<style>`, which Svelte would compile -->
<svelte:head>
  <svelte:element this={'style'}>{themeStyles}</svelte:element>
</svelte:head>

{#if themeFonts}
  <Fonts fonts={themeFonts} />
{/if}

{#if current}
  <Guard>
    {@render children()}
  </Guard>
{/if}
