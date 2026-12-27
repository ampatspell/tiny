<script lang="ts">
  import { elementContainsEventTarget, isEscape } from '#lib/utils/dom.js';
  import { keepTabIn, returnFocus } from '#lib/utils/focus.js';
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
  let args = $derived(floater.args);

  let element = $state<HTMLDivElement>();

  let onWindowClick = (e: MouseEvent) => {
    if (element && isTopmost) {
      if (!elementContainsEventTarget(element, e)) {
        e.preventDefault();
        e.stopPropagation();
        floater.close();
      }
    }
  };

  // Before the page gets it, which then doesn't: Escape would also close a sidebar under it, or clear a grid's selection
  let onKey = (e: KeyboardEvent) => {
    if (isTopmost && isEscape(e)) {
      e.stopPropagation();
      floater.close();
    }
  };

  // The page behind it can't be reached until it's closed. After what's in it, which can have a use for Tab
  let onTab = (e: KeyboardEvent) => {
    if (element && isTopmost) {
      keepTabIn(element, e);
    }
  };

  let onRemoved = returnFocus();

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

<svelte:window onclickcapture={onWindowClick} onkeydowncapture={onKey} onkeydown={onTab} />

<div class="floater" style:--x={x} style:--y={y} bind:this={element} {@attach onRemoved}>
  {@render snippet(args)}
</div>

<style lang="scss">
  .floater {
    position: fixed;
    z-index: 2;
    top: var(--y);
    left: var(--x);
  }
</style>
