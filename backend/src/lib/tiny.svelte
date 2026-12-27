<script lang="ts">
  import type { Snippet } from 'svelte';
  import { setFloaters } from './floating/floaters/model.svelte';
  import Floaters from './floating/floaters/floaters.svelte';
  import DisableZoom from './disable-zoom.svelte';
  import { getColorScheme } from './color-scheme.svelte.ts';
  import './tiny.scss';
  // The app's themes' colors, in place of tiny's
  import 'virtual:tiny/theme.css';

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

<div class={['tiny-backend', `scheme-${scheme.effective}`, { keyboard: isKeyboard }]}>
  {@render children?.()}
  <Floaters />
</div>
