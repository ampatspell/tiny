<script lang="ts">
  import { page } from '$app/state';
  import Frame from './frame.svelte';
  import { usePreview } from './model.svelte.ts';

  let preview = usePreview();

  let width = $derived(preview.previewWidth);
  let isOpen = $derived(preview.isOpen);
  let isResizing = $derived(preview.isResizing);
  let isVisible = $derived(!page.error && preview.isVisible);

  let drag: { x: number; width: number } | undefined;

  let onpointerdown = (e: PointerEvent) => {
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
  let onpointermove = (e: PointerEvent) => {
    if (drag) {
      preview.resize(drag.width + drag.x - e.clientX);
    }
  };

  let onpointerup = () => {
    drag = undefined;
    preview.isResizing = false;
  };

  let onpointercancel = () => {
    onpointerup();
  };

  // Removed mid-drag, such as by an error page, it would otherwise stay in place collapsed
  let onRemove = () => {
    return () => {
      preview.isResizing = false;
    };
  };
</script>

{#if isVisible}
  <div
    class="preview"
    class:resizing={isResizing}
    class:collapsed={!isOpen}
    style:--width="{width}px"
    {@attach onRemove}
  >
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="handle" {onpointerdown} {onpointermove} {onpointerup} {onpointercancel}></div>
    {#if isOpen}
      <Frame {isResizing} />
    {/if}
  </div>
{/if}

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
    &.collapsed {
      width: 0;
      border-left: none;
    }
    &.resizing {
      user-select: none;
    }
  }
</style>
