<script lang="ts">
  import { page } from '$app/state';
  import ResizeHandle from '../resize-handle.svelte';
  import Frame from './frame.svelte';
  import { usePreview } from './model.svelte.ts';

  let preview = usePreview();

  let width = $derived(preview.previewWidth);
  let isOpen = $derived(preview.isOpen);
  let isResizing = $derived(preview.isResizing);
  let isVisible = $derived(!page.error && preview.isVisible);

  let onResizing = (isResizing: boolean) => {
    preview.isResizing = isResizing;
  };
</script>

{#if isVisible}
  <div class={['preview', { resizing: isResizing, collapsed: !isOpen }]} style:--width="{width}px">
    <ResizeHandle side="left" {width} onResize={preview.resize} {onResizing} />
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
    &.collapsed {
      width: 0;
      border-left: none;
    }
    &.resizing {
      user-select: none;
    }
  }
</style>
