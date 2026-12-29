<script lang="ts">
  import type { Snippet } from 'svelte';
  import { hasFloaters } from './floating/floaters/model.svelte';
  import DisableZoom from './_disable-zoom.svelte';
  import Tiny from './_tiny.svelte';

  let {
    children,
    isZoomDisabled = true,
  }: {
    /** The pages: tiny's components work in it, and look as they do in the admin. */
    children?: Snippet;
    /**
     * Whether the page can't be zoomed on a phone, by pinch or double-tap, as in the admin. `false` is for pages to read;
     * iOS then also zooms to an input as it gets the focus. @default true
     */
    isZoomDisabled?: boolean;
  } = $props();

  // In another, such as the admin's in one in the app's root layout: the outer one has all of it for this one's children
  let isNested = hasFloaters();
</script>

<!-- A nested one's too: the admin can't be zoomed, even if the app's pages can -->
{#if isZoomDisabled}
  <DisableZoom />
{/if}

{#if isNested}
  {@render children?.()}
{:else}
  <Tiny {children} />
{/if}
