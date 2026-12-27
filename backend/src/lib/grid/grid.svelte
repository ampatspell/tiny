<script lang="ts" generics="T extends object">
  import TablerPhoto from '#lib/icons/tabler--photo.svelte';
  import Placeholder from '#lib/placeholder.svelte';
  import { getter } from '#lib/utils/options.svelte.js';
  import { px } from '#lib/utils/style.js';
  import type { Snippet } from 'svelte';
  import type { AspectRatio } from '../utils/aspect-ratio.ts';
  import { getActiveInputElement } from '../utils/dom.ts';
  import Cell from './cell.svelte';
  import { setGridContext, type Direction } from './model.svelte.ts';
  import { createFileDropModel, fileDrop } from '../file-drop.svelte.ts';
  import { files, type LocalFile } from '../files.svelte.ts';
  import { isAcceptingImages } from '../utils/utils.ts';
  import { useBusy } from '../busy.svelte.ts';
  import { useGridSortable } from './sortable.svelte.ts';
  import { createGridSelection, selectModeFor } from './selection.svelte.ts';

  let {
    accept,
    models,
    padding,
    gap,
    aspectRatio,
    selection = [],
    onSelect,
    onDrop: _onDrop,
    onReorder,
    children,
  }: {
    accept?: string[];
    onDrop?: (files: LocalFile[]) => void;
    models: T[];
    padding?: number;
    gap?: number;
    aspectRatio?: AspectRatio;
    selection?: T[];
    onSelect?: (selection: T[]) => void;
    onReorder?: (models: T[]) => void;
    children: Snippet<[{ model: T; isSelected: boolean }]>;
  } = $props();

  let busy = useBusy();
  let width = $state<number>();

  let selector = createGridSelection<T>({
    models: getter(() => models),
    selection: getter(() => selection),
    onSelect: getter(() => onSelect),
  });

  let context = setGridContext<T>({
    active: getter(() => selector.active),
    models: getter(() => models),
    width: getter(() => width),
    padding: getter(() => padding),
    gap: getter(() => gap),
    aspectRatio: getter(() => aspectRatio),
  });

  let size = $derived(context.size);

  // Dragging an unselected model selects it, like Finder
  let onDragStart = (model: T) => {
    if (!selector.isSelected(model)) {
      selector.select(model);
    }
  };

  let sortable = useGridSortable<T>({
    models: getter(() => models),
    selection: getter(() => selection),
    isEnabled: getter(() => !busy.isBusy),
    onDragStart,
    onReorder: getter(() => onReorder),
  });

  let ordered = $derived(sortable.ordered);

  let onClickOutside = () => {
    if (busy.isBusy || sortable.isDragging) {
      return;
    }
    selector.clear();
  };

  let onClick = (model: T, e: MouseEvent) => {
    if (busy.isBusy) {
      return;
    }
    let mode = selectModeFor(e);
    // A second click on the only one selected: a full grid has nowhere else to click, and a touch screen no Escape
    if (mode === 'replace' && selection.length === 1 && selector.isSelected(model)) {
      selector.clear();
    } else {
      selector.select(model, mode);
    }
  };

  let onKey = (e: KeyboardEvent) => {
    if (busy.isBusy || sortable.isDragging) {
      return;
    }
    if (!getActiveInputElement()) {
      if (e.key === 'Escape') {
        selector.clear();
      } else {
        let map: { [key: string]: Direction } = {
          ArrowLeft: 'left',
          ArrowRight: 'right',
          ArrowUp: 'up',
          ArrowDown: 'down',
        };
        let direction = map[e.key];
        if (direction) {
          let next = context.navigate(direction);
          if (next) {
            e.preventDefault();
            selector.select(next);
            scrollTo(next);
          }
        }
      }
    }
  };

  let cells = $state<Cell<T>[]>([]);

  const scrollTo = (model: T) => {
    cells.find((cell) => cell?.matches(model))?.scrollIntoView();
  };

  export { scrollTo };

  let onDrop = (selected: File[]) => {
    if (busy.isBusy) {
      return;
    }
    let local = selected.map((file) => files.create.local({ file }));
    _onDrop?.(local);
  };

  let drop = createFileDropModel({
    accept: getter(() => accept),
    onDrop,
    multiple: true,
  });

  let placeholder = $derived.by(() => {
    let type = isAcceptingImages(accept) ? 'images' : 'files';
    if (drop.isOver) {
      return `Drop ${type} here`;
    }
    return `No ${type} yet`;
  });
</script>

<svelte:window onkeydown={onKey} />

<div
  class={['grid', { busy: busy.isBusy }]}
  style:--gap={px(context.gap)}
  style:--padding={px(context.padding)}
  {@attach fileDrop(drop)}
  bind:clientWidth={width}
>
  {#if models.length}
    {#if size}
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="overflow" onclick={onClickOutside}>
        <div class="content" style:--width={px(size.width)}>
          {#each ordered as model, idx (model)}
            <Cell {model} index={idx} {sortable} {onClick} bind:this={cells[idx]}>
              {@render children({ model, isSelected: selector.isSelected(model) })}
            </Cell>
          {/each}
        </div>
      </div>
    {/if}
  {:else}
    <Placeholder label={placeholder} icon={TablerPhoto} />
  {/if}
</div>

<style lang="scss">
  .grid {
    flex: 1;
    overflow: hidden;
    user-select: none;
    position: relative;
    display: flex;
    flex-direction: column;
    > .overflow {
      position: absolute;
      top: var(--padding);
      left: var(--padding);
      bottom: var(--padding);
      right: var(--padding);
      overflow: auto;
      > .content {
        width: var(--width);
        display: flex;
        flex-direction: row;
        flex-wrap: wrap;
        gap: var(--gap);
      }
    }
    &.busy {
      pointer-events: none;
    }
  }
</style>
