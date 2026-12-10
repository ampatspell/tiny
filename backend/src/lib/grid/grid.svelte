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
  import { createGridSortable } from './sortable.svelte.ts';

  let {
    accept,
    models,
    padding,
    gap,
    aspectRatio,
    selected,
    onSelect,
    onDrop: _onDrop,
    onMove,
    children,
  }: {
    accept?: string[];
    onDrop?: (files: LocalFile[]) => void;
    models: T[];
    padding?: number;
    gap?: number;
    aspectRatio?: AspectRatio;
    selected?: T | undefined;
    onSelect?: (value: T | undefined) => void;
    onMove?: (from: number, to: number) => void;
    children: Snippet<[{ model: T; isSelected: boolean }]>;
  } = $props();

  let busy = useBusy();
  let width = $state<number>();

  let context = setGridContext<T>({
    selected: getter(() => selected),
    models: getter(() => models),
    width: getter(() => width),
    padding: getter(() => padding),
    gap: getter(() => gap),
    aspectRatio: getter(() => aspectRatio),
  });

  let size = $derived(context.size);

  let sortable = createGridSortable<T>({
    models: getter(() => models),
    isEnabled: getter(() => !busy.isBusy),
    onMove: getter(() => onMove),
  });

  let ordered = $derived(sortable.ordered);

  let onClickOutside = () => {
    if (busy.isBusy || sortable.isDragging) {
      return;
    }
    onSelect?.(undefined);
  };

  let onKey = (e: KeyboardEvent) => {
    if (busy.isBusy || sortable.isDragging) {
      return;
    }
    if (!getActiveInputElement()) {
      if (e.key === 'Escape') {
        onSelect?.(undefined);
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
            onSelect?.(next);
            let cell = cells.find((cell) => cell.matches(next));
            cell?.scrollIntoView();
          }
        }
      }
    }
  };

  let cells = $state<Cell<T>[]>([]);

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
  class="grid"
  class:busy={busy.isBusy}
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
            <Cell {model} index={idx} {sortable} {onSelect} bind:this={cells[idx]}>
              {@render children({ model, isSelected: model === selected })}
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
