<script module lang="ts">
  export type ItemState = 'regular' | 'critical';
  export type ItemVariant = 'regular' | 'bordered';
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    label,
    state = 'regular',
    variant = 'regular',
    isSelected,
    isExpanded,
    onClick,
    children,
  }: {
    // Its name for screen readers, in place of its text
    label?: string;
    state?: ItemState;
    variant?: ItemVariant;
    isSelected?: boolean;
    // Whether what it opens is open, if it opens something
    isExpanded?: boolean;
    onClick: () => void;
    children: Snippet;
  } = $props();

  let onclick = () => {
    return onClick();
  };
</script>

<button
  type="button"
  class={['item', `state-${state}`, `variant-${variant}`]}
  class:selected={isSelected}
  aria-label={label}
  aria-expanded={isExpanded}
  aria-current={isSelected ? 'true' : undefined}
  {onclick}
>
  {@render children()}
</button>

<style lang="scss">
  .item {
    --height: 24px;
    &.variant-regular {
      --border: none;
      --padding: 10px;
    }
    &.variant-bordered {
      --border: 1px solid var(--tiny-border-color-1);
      --padding: 6px;
    }
    &.state-critical {
      --hover-color: var(--tiny-critical-color);
    }
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 8px;
    height: var(--height);
    min-height: var(--height);
    border: var(--border);
    padding: 0 var(--padding);
    min-width: 0;
    width: 100%;
    border-radius: 3px;
    cursor: default;
    transition:
      0.15s ease-in-out background-color,
      0.15s ease-in-out color;
    &.selected,
    &:hover {
      color: var(--hover-color);
      background: var(--tiny-selected-background-color-1);
    }
  }
</style>
