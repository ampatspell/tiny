<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import { useClickOutside } from '#lib/floating/utils.svelte.js';
  import type { Sidebar } from '#lib/sidebar/context.svelte.js';
  import Handle from '#lib/sidebar/handle.svelte';
  import { isEscape } from '#lib/utils/dom.js';
  import { px } from '#lib/utils/style.js';
  import type { Snippet } from 'svelte';

  let {
    model,
    sidebar,
    children,
  }: {
    /** The sidebar's side, width and whether it's open. */
    model: Sidebar;
    /** What's in the sidebar. */
    sidebar?: Snippet;
    /** The content beside it. */
    children?: Snippet;
  } = $props();

  let side = $derived(model.side);
  let isCompact = $derived(model.isCompact);
  let isOver = $derived(model.isOver);
  let isOpen = $derived(model.isOpen);
  let reference = $derived(model.reference);
  let width = $derived(model.width);
  let uncovered = $derived(model.uncovered);
  let isResizing = $derived(model.isResizing);
  let hasHandle = $derived.by(() => {
    // While it's dragged it stays, closed or not, so the drag can open it again
    if (isResizing) {
      return true;
    }
    return isOpen && !isCompact;
  });

  // Choosing an item in the sidebar navigates, which is done with it
  afterNavigate(() => {
    model.close();
  });

  // Beside the content again: it was open over it, and would be once more as soon as it's compact
  $effect(() => {
    if (!isCompact) {
      model.close();
    }
  });

  let element = $state<HTMLDivElement>();

  useClickOutside(
    () => [element, reference],
    () => model.close(),
  );

  // Before what's under it gets it, which then doesn't, such as a files grid, to clear its selection
  let onKey = (e: KeyboardEvent) => {
    if (isOver && isOpen && isEscape(e)) {
      e.stopImmediatePropagation();
      if (model.isEscapable) {
        model.close();
      }
    }
  };
</script>

<svelte:document onkeydowncapture={onKey} />

<div class={['split-view', `side-${side}`, { resizing: isResizing }]} bind:clientWidth={model.splitViewWidth}>
  <div
    class={['sidebar', { over: isOver, closed: !isOpen }]}
    style:--width={px(width)}
    style:--uncovered={px(uncovered)}
    bind:this={element}
  >
    {@render sidebar?.()}
  </div>
  {#if hasHandle}
    <div class={['edge', { over: isOver }]} style:--uncovered={px(uncovered)}>
      <Handle sidebar={model} />
    </div>
  {/if}
  <div class={['content', { isolated: !uncovered }]}>
    {@render children?.()}
  </div>
</div>

<style lang="scss">
  .split-view {
    --direction: row;
    --border: 1px solid var(--tiny-border-color);
    /* Its own: a split view in another one's content would have the other's */
    --border-left: none;
    --border-right: none;
    &.side-left {
      --border-right: var(--border);
    }
    &.side-right {
      --direction: row-reverse;
      --border-left: var(--border);
    }
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: var(--direction);
    position: relative;
    &.resizing {
      user-select: none;
    }
    > .sidebar {
      width: var(--width);
      display: flex;
      flex-direction: column;
      border-left: var(--border-left);
      border-right: var(--border-right);
      &.over {
        position: absolute;
        top: 0;
        right: 0;
        bottom: 0;
        left: var(--uncovered);
        z-index: 1;
        width: auto;
        border: none;
        background: var(--tiny-background-color);
      }
      /* Kept in place while closed, so it keeps what it loaded and where it is scrolled to */
      &.closed,
      &:empty,
      &:empty + .edge {
        display: none;
      }
    }
    /* Between the two, as wide as nothing */
    > .edge {
      position: relative;
      /* Beside the edge of a split view this one is in, which is there too */
      &.over {
        position: absolute;
        top: 0;
        bottom: 0;
        left: calc(var(--uncovered) + 6px);
      }
    }
    > .content {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      /* A split view in it can have its sidebar open over it, which would cover the edge. Not with some of it left
         uncovered: the edge of what's there, such as a list, is then over the sidebar */
      &.isolated {
        isolation: isolate;
      }
    }
  }
</style>
