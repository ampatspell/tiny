<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import { useClickOutside } from '#lib/floating/utils.svelte.js';
  import { createSidebar, useSidebars } from '#lib/sidebar/context.svelte.js';
  import { isEscape } from '#lib/utils/dom.js';
  import { getter } from '#lib/utils/options.js';
  import type { Snippet } from 'svelte';

  let {
    variant = 'regular',
    isCompact: _isCompact = false,
    isSidebarPinned = false,
    sidebar,
    children,
  }: {
    variant?: 'regular' | 'reverse';
    /** Opens the sidebar over the content on a wide screen too, as on a narrow one. @default false */
    isCompact?: boolean;
    /** Keeps the sidebar open while it's compact, over the content. @default false */
    isSidebarPinned?: boolean;
    sidebar?: Snippet;
    children?: Snippet;
  } = $props();

  let sidebars = useSidebars();
  let model = createSidebar({
    isCompact: getter(() => _isCompact),
    isPinned: getter(() => isSidebarPinned),
  });

  let isCompact = $derived(model.isCompact);
  let isOpen = $derived(model.isOpen);
  let reference = $derived(model.reference);

  $effect(() => {
    return sidebars.add(model);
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

  // For what its content has to show there. On a wide screen it's always open, and stays closed if that gets narrow
  const openSidebar = () => {
    if (isCompact) {
      model.open();
    }
  };

  export { openSidebar };

  let element = $state<HTMLDivElement>();

  useClickOutside(
    () => [element, reference],
    () => {
      if (isOpen) {
        model.close();
      }
    },
  );

  let onKey = (e: KeyboardEvent) => {
    if (isOpen && isEscape(e)) {
      model.close();
    }
  };
</script>

<svelte:window onkeydown={onKey} />

<div class={['split-view', `variant-${variant}`]}>
  <div class={['sidebar', { compact: isCompact, open: isOpen }]} bind:this={element}>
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
    /* Its own: a split view in another one's content would have the other's */
    --border-left: none;
    --border-right: none;
    &.variant-regular {
      --sidebar-width: 260px;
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
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
  }
</style>
