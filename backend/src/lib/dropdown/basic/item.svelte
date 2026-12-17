<script lang="ts" generics="I extends ItemData">
  import type { Snippet } from 'svelte';
  import type { ItemData } from './items.svelte';
  import BaseItem, { type ItemVariant } from '../content/item.svelte';
  import Icon from '../content/icon.svelte';
  import Label from '../content/label.svelte';

  let {
    item,
    isSelected = false,
    onSelect,
    variant,
    children,
  }: {
    item: I;
    isSelected?: boolean;
    onSelect: () => void;
    variant?: ItemVariant;
    children?: Snippet;
  } = $props();

  let state = $derived(item.state);
  let icon = $derived(item.icon);
  let label = $derived(item.label);
</script>

<BaseItem onClick={onSelect} {state} {isSelected} {variant}>
  <Icon {icon} />
  <Label {label} />
  {@render children?.()}
</BaseItem>
