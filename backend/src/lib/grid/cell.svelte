<script lang="ts" generics="T extends object">
  import type { Snippet } from 'svelte';
  import { px } from '../utils/style.ts';
  import { useGridContext } from './model.svelte.ts';
  import type { GridSortable } from './sortable.svelte.ts';

  let {
    model,
    index,
    sortable,
    onClick: _onClick,
    children,
  }: {
    model: T;
    index: number;
    sortable: GridSortable<T>;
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

  let element = $state<HTMLDivElement>();

  const matches = (arg: T) => arg === model;

  const scrollIntoView = () => {
    element?.scrollIntoView({
      behavior: 'smooth',
      inline: 'nearest',
      block: 'nearest',
    });
  };

  export { matches, scrollIntoView };
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  bind:this={element}
  class="cell"
  style:--width={px(context.item?.width)}
  style:--height={px(context.item?.height)}
  {onclick}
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
      color: var(--tiny-white-color);
      font-size: var(--tiny-font-size-small);
      pointer-events: none;
    }
  }
</style>
