<script lang="ts">
  import { beforeNavigate } from '$app/navigation';
  import Button from '#lib/button/button.svelte';
  import Icon from '#lib/button/icon.svelte';
  import TablerX from '#lib/icons/tabler--x.svelte';
  import { elementContainsEventTarget, isEscape } from '#lib/utils/dom.js';
  import { keepTabIn, returnFocus, tabbableIn, takeFocus } from '#lib/utils/focus.js';
  import { prefersReducedMotion } from 'svelte/motion';
  import { fade, fly } from 'svelte/transition';
  import { useMenu } from './context.svelte.ts';
  import Navigation from '../navigation.svelte';

  let menu = useMenu();

  let element = $state<HTMLDivElement>();
  let duration = $derived(prefersReducedMotion.current ? 0 : 200);

  // Not once it's done: a page with unsaved edits first asks whether to leave it, over the page, not the menu
  beforeNavigate(() => {
    menu?.close();
  });

  // Each only while it's open: it's still here as it slides out

  // Before the page gets it, which then doesn't: it would also close a list open over the content
  let onWindowClick = (e: MouseEvent) => {
    if (menu?.isOpen && !elementContainsEventTarget(element, e)) {
      e.preventDefault();
      e.stopPropagation();
      menu.close();
    }
  };

  let onKey = (e: KeyboardEvent) => {
    if (menu?.isOpen && isEscape(e)) {
      e.stopPropagation();
      menu.close();
    }
  };

  let onTab = (e: KeyboardEvent) => {
    if (menu?.isOpen && element) {
      keepTabIn(element, e);
    }
  };

  let onRemoved = returnFocus();

  let onShown = takeFocus((element) => {
    const current = element.querySelector<HTMLElement>('[aria-current]');
    (current ?? tabbableIn(element)[0])?.focus();
  });
</script>

<svelte:window onclickcapture={onWindowClick} onkeydowncapture={onKey} onkeydown={onTab} />

<div class="backdrop" transition:fade={{ duration }}></div>
<div
  class="menu"
  role="dialog"
  aria-modal="true"
  aria-label="Menu"
  tabindex="-1"
  bind:this={element}
  transition:fly={{ x: '-100%', opacity: 1, duration }}
  {@attach onRemoved}
  {@attach onShown}
>
  <!-- Where the button that opened it is -->
  <div class="close">
    <Button label="Close menu" variant="link" onClick={() => menu?.close()}>
      <Icon icon={TablerX} />
    </Button>
  </div>
  <Navigation variant="menu" />
</div>

<style lang="scss">
  .backdrop,
  .menu {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 1;
  }
  .backdrop {
    right: 0;
    background: rgb(0 0 0 / 0.4);
    touch-action: none;
  }
  .menu {
    width: 260px;
    max-width: 80%;
    /* Not at the sides: an item's background goes from one to the other, with the padding its own */
    padding: 10px 0;
    display: flex;
    flex-direction: column;
    background: #333;
    color: #fff;
    > .close {
      display: flex;
      flex-direction: row;
      /* Its icon is above the items' */
      padding: 11px 21px 21px 21px;
      /* The button's, on the menu's background */
      --tiny-color: #fff;
      --tiny-focus-border-color: rgb(255 255 255 / 0.5);
    }
  }
</style>
