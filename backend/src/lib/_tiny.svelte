<script lang="ts">
  import type { Snippet } from 'svelte';
  import { setFloaters } from './floating/floaters/model.svelte';
  import Floaters from './floating/floaters/floaters.svelte';
  import DisableZoom from './disable-zoom.svelte';
  import { getColorScheme } from './color-scheme.svelte.ts';
  import './tiny.scss';

  // The outermost `tiny.svelte`'s look and floaters: there's one on a page
  let { children }: { children?: Snippet } = $props();

  setFloaters();

  let scheme = getColorScheme();

  // Whether Tab was used last, not a click: a text input always matches `:focus-visible`, so `tiny.scss` shows its focus
  // ring only then
  let isKeyboard = $state(false);

  let onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Tab') {
      isKeyboard = true;
    }
  };

  let onPointerDown = () => {
    isKeyboard = false;
  };
</script>

<svelte:window onkeydowncapture={onKeyDown} onpointerdowncapture={onPointerDown} />

<DisableZoom />

<div class={['tiny', `scheme-${scheme.current}`, { keyboard: isKeyboard }]}>
  {@render children?.()}
  <Floaters />
</div>
