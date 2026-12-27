<script lang="ts" generics="T extends object">
  import type { Snippet } from 'svelte';
  import { onKeys } from '../utils/focus.ts';
  import { px } from '../utils/style.ts';
  import { useGridContext } from './model.svelte.ts';
  import type { GridSortable } from './sortable.svelte.ts';

  let {
    model,
    index,
    sortable,
    isSelected,
    onClick: _onClick,
    children,
  }: {
    model: T;
    index: number;
    sortable: GridSortable<T>;
    isSelected: boolean;
    onClick?: (model: T, e: MouseEvent) => void;
    children: Snippet;
  } = $props();

  let context = useGridContext();

  let attachment = $derived(sortable.sortable(model, () => index));

  // The number of models dragged with this one, when there's more than one
  let count = $derived.by(() => {
    const count = sortable.countFor(model);
    if (count > 1) {
      return count;
    }
    return undefined;
  });

  let onclick = (e: MouseEvent) => {
    e.stopPropagation();
    _onClick?.(model, e);
  };

  // As a click does. Not on something in the cell, such as a button, which has a use for these keys itself
  let press = onKeys((key, element) => {
    if (element === document.activeElement && (key === 'Enter' || key === ' ')) {
      return () => element.click();
    }
  });

  let onfocus = () => {
    context.focused = model;
  };

  let onblur = () => {
    context.focused = undefined;
  };

  let element = $state<HTMLDivElement>();

  const matches = (arg: T) => arg === model;

  const scrollIntoView = () => {
    element?.scrollIntoView({
      behavior: 'smooth',
      inline: 'nearest',
      block: 'nearest',
    });
  };

  const focus = () => {
    element?.focus({ preventScroll: true });
  };

  export { matches, scrollIntoView, focus };
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<div
  bind:this={element}
  class="cell"
  role="option"
  aria-selected={isSelected}
  tabindex={context.tabbable === model ? 0 : -1}
  style:--width={px(context.item?.width)}
  style:--height={px(context.item?.height)}
  {onclick}
  {onfocus}
  {onblur}
  {@attach press}
  {@attach attachment}
>
  {@render children()}
  {#if count}
    <div class="count">{count}</div>
  {/if}
</div>

<style lang="scss">
  .cell {
    display: flex;
    flex-direction: column;
    width: var(--width);
    height: var(--height);
    position: relative;
    /* As the item's border, for the focus ring over it */
    border-radius: 4px;
    > .count {
      position: absolute;
      top: -6px;
      right: -6px;
      min-width: 22px;
      height: 22px;
      padding: 0 6px;
      border-radius: 11px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--tiny-accent-color-2);
      color: var(--tiny-on-accent-color);
      font-size: var(--tiny-font-size-small);
      pointer-events: none;
    }
  }
</style>
