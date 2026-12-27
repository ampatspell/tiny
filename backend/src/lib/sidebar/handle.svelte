<script lang="ts">
  import { elementContainsEventTarget } from '../utils/dom.ts';
  import type { Sidebar } from './context.svelte.ts';

  // The sidebar's edge, dragged to resize it. Its parent is positioned, and starts where the edge is
  let { sidebar }: { sidebar: Sidebar } = $props();

  let element = $state<HTMLDivElement>();

  let drag: { x: number; width: number } | undefined;

  let onpointerdown = (e: PointerEvent) => {
    if (e.button !== 0) {
      return;
    }
    e.preventDefault();
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, width: sidebar.width };
    sidebar.isResizing = true;
  };

  let onpointermove = (e: PointerEvent) => {
    if (drag) {
      const moved = e.clientX - drag.x;
      sidebar.resize(sidebar.side === 'left' ? drag.width + moved : drag.width - moved);
    }
  };

  let onEnd = () => {
    if (drag) {
      drag = undefined;
      sidebar.isResizing = false;
    }
  };

  // A drag ends with a click, which the page doesn't get: it would close a sidebar open over the content
  let onWindowClick = (e: MouseEvent) => {
    if (elementContainsEventTarget(element, e)) {
      e.stopPropagation();
    }
  };

  // Removed mid-drag, such as by an error page, it would otherwise never end
  $effect(() => {
    return () => onEnd();
  });
</script>

<svelte:window onclickcapture={onWindowClick} />

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="handle"
  {onpointerdown}
  {onpointermove}
  onpointerup={onEnd}
  onpointercancel={onEnd}
  bind:this={element}
></div>

<style lang="scss">
  .handle {
    position: absolute;
    top: 0;
    bottom: 0;
    left: -3px;
    width: 6px;
    z-index: 1;
    cursor: col-resize;
    touch-action: none;
  }
</style>
