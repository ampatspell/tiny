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
</div>

<style lang="scss">
  .cell {
    display: flex;
    flex-direction: column;
    width: var(--width);
    height: var(--height);
  }
</style>
