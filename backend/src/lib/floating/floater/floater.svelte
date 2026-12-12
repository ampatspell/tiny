<script lang="ts">
  import { elementContainsEventTarget, getActiveInputElement } from '#lib/utils/dom.js';
  import { autoUpdate, computePosition } from '@floating-ui/dom';
  import { px } from '../../utils/style';
  import { useFloaters } from '../floaters/model.svelte.ts';
  import type { Floater as TFloater } from './model.svelte.ts';

  let { floater }: { floater: TFloater } = $props();

  let floaters = useFloaters();
  // Only the one opened last closes on a click outside it or Escape: a dropdown opened in another floater is outside
  // that one, which stays open
  let isTopmost = $derived(floaters.isTopmost(floater));

  let reference = $derived(floater.reference);
  let snippet = $derived(floater.snippet);
  let opts = $derived(floater.opts);

  let element = $state<HTMLDivElement>();

  // A click outside closes it. On its reference, such as the button that opened it, that is all the click does, so it
  // doesn't open it again; any other click goes on to what it is on
  let onWindowClick = (e: MouseEvent) => {
    if (element && isTopmost && !elementContainsEventTarget(element, e)) {
      if (elementContainsEventTarget(reference, e)) {
        e.preventDefault();
        e.stopPropagation();
      }
      floater.close();
    }
  };

  let onKey = (e: KeyboardEvent) => {
    if (isTopmost && e.key === 'Escape' && !getActiveInputElement()) {
      floater.close();
    }
  };

  let position = $state<{ x: number; y: number }>();
  let x = $derived(px(position?.x));
  let y = $derived(px(position?.y));

  const update = async () => {
    if (reference && element) {
      position = await computePosition(reference, element, floater.position);
    }
  };

  $effect(() => {
    if (reference && element) {
      return autoUpdate(reference, element, () => update());
    }
  });
</script>

<svelte:window onclickcapture={onWindowClick} onkeydown={onKey} />

<div class="floater" style:--x={x} style:--y={y} bind:this={element}>
  {@render snippet(opts)}
</div>

<style lang="scss">
  .floater {
    position: fixed;
    z-index: 2;
    top: var(--y);
    left: var(--x);
  }
</style>
