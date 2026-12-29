<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import type { Snippet } from 'svelte';
  import type { PageGroup } from './links';
  import Navigation from './navigation.svelte';

  // A section of the site, such as the docs: its pages' navigation beside the page
  let { label, groups, children }: { label: string; groups: PageGroup[]; children: Snippet } = $props();

  // On a narrow screen, where the navigation is hidden until it's opened
  let isOpen = $state(false);

  let onclick = () => {
    isOpen = !isOpen;
  };

  afterNavigate(() => {
    isOpen = false;
  });
</script>

<div class="section">
  <button class="toggle" type="button" aria-expanded={isOpen} aria-controls="section-navigation" {onclick}>
    {isOpen ? 'Close' : `All ${label}`}
  </button>
  <div class={['sidebar', { open: isOpen }]} id="section-navigation">
    <Navigation {label} {groups} />
  </div>
  <main class="content">
    {@render children()}
  </main>
</div>

<style lang="scss">
  .section {
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    // Tiny's is 1, for its single lines: here descriptions and modules' names wrap
    line-height: 1.3;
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
      border-right: 1px solid var(--tiny-border-color);
    }
    > .content {
      flex: 1;
      min-width: 0;
    }
  }

  // CSS's, not `compact`, which is `false` on the server: a phone would get the wide layout until the page hydrates
  @media (max-width: 720px) {
    .section {
      flex-direction: column;
      align-items: stretch;
      > .toggle {
        display: block;
        appearance: none;
        padding: 12px 20px;
        border: none;
        border-bottom: 1px solid var(--tiny-border-color);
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
        border-bottom: 1px solid var(--tiny-border-color);
        &.open {
          display: block;
        }
      }
    }
  }
</style>
