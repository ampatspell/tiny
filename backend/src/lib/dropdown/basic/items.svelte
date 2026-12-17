<script module lang="ts">
  import type { Component } from 'svelte';
  import Item from './item.svelte';
  import type { ItemState } from '../content/item.svelte';

  export type ItemData = {
    icon?: Component;
    label?: string;
    state?: ItemState;
  };
</script>

<script lang="ts" generics="I extends ItemData">
  import { buttonsIn, moveFocus, takeFocus } from '#lib/utils/focus.js';

  let {
    items,
    selected,
    onSelect,
  }: {
    items: I[];
    selected: I | undefined;
    onSelect: (item: I | undefined) => void;
  } = $props();

  // The selected item, else the first that isn't critical, such as Remove, for Enter held down not to choose it
  let focus = (element: HTMLElement) => {
    let idx = items.findIndex((item) => item === selected);
    if (idx === -1) {
      idx = items.findIndex((item) => item.state !== 'critical');
    }
    buttonsIn(element)[Math.max(idx, 0)]?.focus({ preventScroll: true });
  };
</script>

<div class="items" {@attach takeFocus(focus)} {@attach moveFocus}>
  {#each items as item (item)}
    <Item {item} onSelect={() => onSelect(item)} isSelected={item === selected} />
  {/each}
</div>

<style lang="scss">
  .items {
    display: flex;
    flex-direction: column;
  }
</style>
