<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    children,
    isSelected,
    hasError = false,
  }: { children?: Snippet; isSelected: boolean; hasError?: boolean } = $props();
</script>

<div class={['item', { selected: isSelected, error: hasError }]}>
  {@render children?.()}
</div>

<style lang="scss">
  .item {
    position: relative;
    /* The tint's `z-index` is only for what's in here: not above a sidebar over the grid */
    isolation: isolate;
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    border-radius: 4px;
    transition: 0.15s ease-in-out border-color;
    border: 2px solid transparent;
    padding: 1px;
    &.selected {
      border-color: var(--tiny-accent-color-2);
    }
    &::before {
      content: '';
      position: absolute;
      inset: 1px;
      border-radius: 2px;
      opacity: 0.2;
      pointer-events: none;
      z-index: 1;
      transition: 0.15s ease-in-out background-color;
    }
    &.error {
      &::before {
        background: var(--tiny-critical-color);
      }
    }
  }
</style>
