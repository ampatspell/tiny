<script lang="ts">
  import { resolve } from '$app/paths';
  import type { Preview } from './model.svelte.ts';

  let { preview }: { preview: Preview } = $props();

  let src = resolve('/');
  let width = $derived(preview.width);
  let isOpen = $derived(preview.isOpen);
  let isResizing = $derived(preview.isResizing);

  let drag: { x: number; width: number } | undefined;

  let onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) {
      return;
    }
    e.preventDefault();
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, width };
    preview.isResizing = true;
  };

  // The handle is on the left edge, so dragging left widens it
  let onPointerMove = (e: PointerEvent) => {
    if (drag) {
      preview.resize(drag.width + drag.x - e.clientX);
    }
  };

  let onPointerUp = () => {
    drag = undefined;
    preview.isResizing = false;
  };

  // Removed mid-drag, such as by an error page, it would otherwise stay in place collapsed
  $effect(() => {
    return () => {
      preview.isResizing = false;
    };
  });
</script>

<div class={['preview', isResizing && 'resizing', !isOpen && 'collapsed']} style:--width="{width}px">
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="handle"
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={onPointerUp}
    onpointercancel={onPointerUp}
  ></div>
  <iframe {src} title="Preview"></iframe>
</div>

<style lang="scss">
  .preview {
    width: var(--width);
    display: flex;
    flex-direction: column;
    position: relative;
    border-left: 1px solid var(--tiny-border-color-1);
    padding: 5px;
    > .handle {
      position: absolute;
      top: 0;
      bottom: 0;
      left: -3px;
      width: 6px;
      z-index: 1;
      cursor: col-resize;
      touch-action: none;
    }
    > iframe {
      flex: 1;
      width: 100%;
      border: none;
      border-radius: 12px;
    }
    &.collapsed {
      width: 0;
      border-left: none;
      > iframe {
        visibility: hidden;
      }
    }
    &.resizing {
      user-select: none;
      > iframe {
        pointer-events: none;
      }
    }
  }
</style>
