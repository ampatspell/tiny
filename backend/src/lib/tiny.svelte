<script lang="ts">
  import type { Snippet } from 'svelte';
  import { setFloaters } from './floating/floaters/model.svelte';
  import Floaters from './floating/floaters/floaters.svelte';
  import DisableZoom from './disable-zoom.svelte';
  import './tiny.scss';

  let { children }: { children?: Snippet } = $props();

  setFloaters();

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

<div class={['tiny-backend', { keyboard: isKeyboard }]}>
  {@render children?.()}
  <Floaters />
</div>
