<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import Navigation from '#lib/docs/navigation.svelte';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();

  // On a narrow screen, where the navigation is hidden until it's opened
  let isOpen = $state(false);

  let onclick = () => {
    isOpen = !isOpen;
  };

  afterNavigate(() => {
    isOpen = false;
  });
</script>

<div class="docs">
  <button class="toggle" type="button" aria-expanded={isOpen} aria-controls="docs-navigation" {onclick}>
    {isOpen ? 'Close' : 'All docs'}
  </button>
  <div class="sidebar" class:open={isOpen} id="docs-navigation">
    <Navigation />
  </div>
  <main class="content">
    {@render children()}
  </main>
</div>

<style lang="scss">
  .docs {
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    > .toggle {
      display: none;
    }
    > .sidebar {
      position: sticky;
      top: var(--site-header-height);
      width: 240px;
      height: calc(100dvh - var(--site-header-height));
      flex-shrink: 0;
      overflow-y: auto;
      border-right: 1px solid var(--tiny-border-color-1);
    }
    > .content {
      flex: 1;
      min-width: 0;
    }
  }

  // CSS's, not `compact`, which is `false` on the server: a phone would get the wide layout until the page hydrates
  @media (max-width: 720px) {
    .docs {
      flex-direction: column;
      align-items: stretch;
      > .toggle {
        display: block;
        appearance: none;
        padding: 12px 20px;
        border: none;
        border-bottom: 1px solid var(--tiny-border-color-1);
        background: none;
        color: inherit;
        text-align: left;
        cursor: pointer;
      }
      > .sidebar {
        display: none;
        position: static;
        width: auto;
        height: auto;
        border-right: none;
        border-bottom: 1px solid var(--tiny-border-color-1);
        &.open {
          display: block;
        }
      }
    }
  }
</style>
