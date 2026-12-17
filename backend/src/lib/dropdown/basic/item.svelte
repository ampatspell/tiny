<script lang="ts" generics="I extends ItemData">
  import type { Snippet } from 'svelte';
  import type { ItemData } from './items.svelte';
  import BaseItem, { type ItemVariant } from '../content/item.svelte';
  import Icon from '../content/icon.svelte';
  import Label from '../content/label.svelte';
  import { withValue } from '#lib/utils/string.js';

  let {
    item,
    label,
    isSelected = false,
    isExpanded,
    onSelect,
    variant,
    children,
  }: {
    item: I;
    // What it's a choice of, such as a field's label, for screen readers
    label?: string;
    isSelected?: boolean;
    isExpanded?: boolean;
    onSelect: () => void;
    variant?: ItemVariant;
    children?: Snippet;
  } = $props();

  let state = $derived(item.state);
  let icon = $derived(item.icon);
  let text = $derived(item.label);
  // The blank item, which shows nothing, has a name too
  let name = $derived(withValue(label, text));
</script>

<BaseItem label={name} onClick={onSelect} {state} {isSelected} {isExpanded} {variant}>
  <Icon {icon} />
  <Label label={text} />
  {@render children?.()}
</BaseItem>
