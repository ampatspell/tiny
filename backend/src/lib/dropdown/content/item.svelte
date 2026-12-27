<script module lang="ts">
  export type ItemState = 'regular' | 'critical';
  export type ItemVariant = 'regular' | 'bordered';
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { AriaAttributes } from 'svelte/elements';

  let {
    aria,
    state = 'regular',
    variant = 'regular',
    isSelected,
    onClick,
    children,
  }: {
    // For screen readers, such as its name, in place of its text, or whether what it opens is open
    aria?: AriaAttributes;
    state?: ItemState;
    variant?: ItemVariant;
    isSelected?: boolean;
    onClick: () => void;
    children: Snippet;
  } = $props();

  let onclick = () => {
    return onClick();
  };
</script>

<button
  type="button"
  class={['item', `state-${state}`, `variant-${variant}`, { selected: isSelected }]}
  aria-current={isSelected ? 'true' : undefined}
  {...aria}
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
      --background: none;
      --hover-background: var(--tiny-selected-background-color);
    }
    &.variant-bordered {
      --border: 1px solid var(--tiny-border-color);
      --padding: 6px;
      --background: var(--tiny-input-background-color);
      --hover-background: color-mix(in srgb, var(--tiny-color) 5%, var(--tiny-input-background-color));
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
    background: var(--background);
    padding: 0 var(--padding);
    min-width: 0;
    width: 100%;
    border-radius: 3px;
    cursor: default;
    /* As the card's they're in, which would cut off their focus ring */
    &.variant-regular {
      &:first-child {
        border-top-left-radius: var(--border-radius);
        border-top-right-radius: var(--border-radius);
      }
      &:last-child {
        border-bottom-left-radius: var(--border-radius);
        border-bottom-right-radius: var(--border-radius);
      }
    }
    transition:
      0.15s ease-in-out background-color,
      0.15s ease-in-out color;
    &.selected,
    &:hover {
      color: var(--hover-color);
      background: var(--hover-background);
    }
  }
</style>
