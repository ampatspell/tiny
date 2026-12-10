<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import { useFloaters } from '#lib/floating/floaters/model.svelte.js';
  import { Sidebar, useSidebars } from '#lib/sidebar/model.svelte.js';
  import { elementContainsEventTarget, getActiveInputElement } from '#lib/utils/dom.js';
  import type { Snippet } from 'svelte';

  let {
    variant = 'regular',
    sidebar,
    children,
  }: {
    variant?: 'regular' | 'wide' | 'reverse';
    sidebar?: Snippet;
    children?: Snippet;
  } = $props();

  let floaters = useFloaters();
  let sidebars = useSidebars();
  let model = new Sidebar();

  // Without a header above to show the kebab button in, the sidebar stays a column
  let isCompact = $derived(!!sidebars && model.isCompact);
  let isOpen = $derived(!!sidebars && model.isOpen);
  let reference = $derived(model.reference);

  $effect(() => {
    return sidebars?.add(model);
  });

  // Choosing an item in the sidebar navigates, which is done with it
  afterNavigate(() => {
    model.close();
  });

  let element = $state<HTMLDivElement>();

  // A floater opened from the sidebar (a dropdown, a confirmation) closes first
  let isTopmost = $derived(floaters.isTopmost());

  let onWindowClick = (e: MouseEvent) => {
    if (isOpen && isTopmost) {
      if (!elementContainsEventTarget(element, e) && !elementContainsEventTarget(reference, e)) {
        model.close();
      }
    }
  };

  let onKey = (e: KeyboardEvent) => {
    if (isOpen && isTopmost && e.key === 'Escape' && !getActiveInputElement()) {
      model.close();
    }
  };
</script>

<svelte:window onclickcapture={onWindowClick} onkeydown={onKey} />

<div class={['split-view', `variant-${variant}`]}>
  <div class="sidebar" class:compact={isCompact} class:open={isOpen} bind:this={element}>
    {@render sidebar?.()}
  </div>
  <div class="content">
    {@render children?.()}
  </div>
</div>

<style lang="scss">
  .split-view {
    --direction: row;
    --border: 1px solid var(--tiny-border-color-1);
    &.variant-regular {
      --sidebar-width: 260px;
      --border-right: var(--border);
    }
    &.variant-wide {
      --sidebar-width: 320px;
      --border-right: var(--border);
    }
    &.variant-reverse {
      --sidebar-width: 320px;
      --direction: row-reverse;
      --border-left: var(--border);
    }
    flex: 1;
    display: flex;
    flex-direction: var(--direction);
    position: relative;
    > .sidebar {
      width: var(--sidebar-width);
      display: flex;
      flex-direction: column;
      border-left: var(--border-left);
      border-right: var(--border-right);
      &:empty {
        display: none;
      }
      /* Kept in place while closed, so it keeps what it loaded and where it is scrolled to */
      &.compact {
        display: none;
        &.open:not(:empty) {
          display: flex;
          position: absolute;
          top: 0;
          left: 0;
          bottom: 0;
          z-index: 1;
          width: 100%;
          border: none;
          background: var(--tiny-white-color);
        }
      }
    }
    > .content {
      flex: 1;
      display: flex;
      flex-direction: column;
    }
  }
</style>
