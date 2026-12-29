<script lang="ts">
  import { useBackend } from '../context.svelte.ts';
  import Item, { type ItemVariant } from './item.svelte';
  import Preview from '#lib/preview/navigation/item.svelte';

  let {
    variant = 'bar',
  }: {
    /** `bar` is a column of icons beside the page, `menu` has their names too. @default 'bar' */
    variant?: ItemVariant;
  } = $props();

  let backend = useBackend();
</script>

<div class={['navigation', `variant-${variant}`]}>
  <div class="items flex">
    {#each backend.items as item (item.route)}
      <Item
        {variant}
        isCurrent={item.isCurrent}
        isSeparated={item.isSeparated}
        icon={item.icon}
        name={item.name}
        route={item.route}
      />
    {/each}
  </div>
  <div class="items">
    <Preview {variant} />
  </div>
</div>

<style lang="scss">
  .navigation {
    flex: 1;
    min-height: 0;
    background: var(--tiny-navigation-background-color);
    color: var(--tiny-navigation-color);
    display: flex;
    flex-direction: column;
    &.variant-bar {
      position: relative;
      width: min-content;
      /* Over the items, whose backgrounds go to the edge */
      &::after {
        content: '';
        position: absolute;
        top: 0;
        right: 0;
        bottom: 0;
        width: 1px;
        background: var(--tiny-navigation-border-color);
        pointer-events: none;
      }
    }
    > .items {
      display: flex;
      flex-direction: column;
      /* Scrolls when there are more than fit, with the preview's still in view. From `0px`, so that they don't make the
         page higher than the window */
      &.flex {
        flex: 1 1 0px;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
      }
    }
    /* A scrollbar that takes up room would cover the icons */
    &.variant-bar > .items.flex {
      scrollbar-width: none;
    }
  }
</style>
