<script lang="ts" generics="I extends ItemData">
  import type { Snippet } from 'svelte';
  import type { ItemData } from './items.svelte';
  import BaseItem, { type ItemVariant } from '../content/item.svelte';
  import Icon from '../content/icon.svelte';
  import { isTruthy } from '#lib/utils/array.js';
  import Label from '../content/label.svelte';

  let {
    item,
    name,
    isSelected = false,
    isOpen,
    onSelect,
    variant,
    children,
  }: {
    item: I;
    // What it's a choice of, such as a field's label, for screen readers: named with the item chosen
    name?: string;
    isSelected?: boolean;
    isOpen?: boolean;
    onSelect: () => void;
    variant?: ItemVariant;
    children?: Snippet;
  } = $props();

  let state = $derived(item.state);
  let icon = $derived(item.icon);
  let label = $derived(item.label);
  // The blank item, which shows nothing, needs a name too
  let spoken = $derived([name, label ?? 'None'].filter(isTruthy).join(': '));
</script>

<BaseItem name={spoken} onClick={onSelect} {state} {isSelected} {isOpen} {variant}>
  <Icon {icon} />
  <Label {label} />
  {@render children?.()}
</BaseItem>
