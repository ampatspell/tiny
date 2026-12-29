<script lang="ts" generics="T extends ItemData">
  import type { AriaAttributes } from 'svelte/elements';
  import Item from './item.svelte';
  import type { ItemData } from './items.svelte';
  import Content from './content.svelte';
  import Chevron from '../content/chevron.svelte';
  import Clickable from '../content/clickable.svelte';

  let {
    aria,
    items: _items,
    selected: _selected,
    onSelect: _onSelect,
    isRequired = false,
  }: {
    /** For screen readers, such as a field's error; its name, such as a field's label, is read with the value. */
    aria?: AriaAttributes;
    /** What there is to pick from, each with a `label`, and an `icon` if it has one. */
    items: T[];
    /** The one that's picked, one of `items`, the same object: kept in `$state.raw`, not `$state`. */
    selected: T | undefined;
    /** Called with the one picked, `undefined` for the blank one. */
    onSelect: (choice: T | undefined) => void;
    /** Whether there's no blank item. @default false */
    isRequired?: boolean;
  } = $props();

  let blank = {} as T;
  let selected = $derived(_selected ?? blank);

  let items = $derived.by<T[]>(() => {
    if (!isRequired) {
      return [blank, ..._items];
    }
    return _items;
  });

  let onSelect = (close: () => void) => (item: T | undefined) => {
    _onSelect(item === blank ? undefined : item);
    close();
  };
</script>

<Clickable>
  {#snippet content({ close })}
    <Content {items} {selected} onSelect={onSelect(close)} />
  {/snippet}
  {#snippet children({ isOpen, open })}
    <Item aria={{ ...aria, 'aria-expanded': isOpen }} item={selected} onSelect={open} variant="bordered">
      <Chevron {isOpen} />
    </Item>
  {/snippet}
</Clickable>
