<script lang="ts" generics="I extends ItemData">
  import type { Snippet } from 'svelte';
  import type { AriaAttributes } from 'svelte/elements';
  import type { ItemData } from './items.svelte';
  import BaseItem, { type ItemVariant } from '../content/item.svelte';
  import Icon from '../content/icon.svelte';
  import Label from '../content/label.svelte';
  import { labelOf } from '#lib/utils/aria.js';
  import { withValue } from '#lib/utils/string.js';

  let {
    item,
    aria,
    isSelected = false,
    onSelect,
    variant,
    children,
  }: {
    item: I;
    // For screen readers; its name, such as a field's label, is read with the item's
    aria?: AriaAttributes;
    isSelected?: boolean;
    onSelect: () => void;
    variant?: ItemVariant;
    children?: Snippet;
  } = $props();

  let state = $derived(item.state);
  let icon = $derived(item.icon);
  let text = $derived(item.label);
  // The blank item, which shows nothing, has a name too
  let name = $derived(withValue(labelOf(aria), text));
</script>

<BaseItem aria={{ ...aria, 'aria-label': name }} onClick={onSelect} {state} {isSelected} {variant}>
  <Icon {icon} />
  <Label label={text} />
  {@render children?.()}
</BaseItem>
