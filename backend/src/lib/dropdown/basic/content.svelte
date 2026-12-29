<script lang="ts" generics="T extends ItemData">
  import Card from '#lib/card.svelte';
  import Items, { type ItemData } from './items.svelte';

  let {
    items,
    selected,
    onSelect,
  }: {
    /** What there is to pick from: each a `label`, with an `icon` or a `state`, `critical` being red under the mouse. */
    items: T[];
    /** The one that's picked, `undefined` for a menu of what to do. */
    selected: T | undefined;
    /** Called with the one picked. */
    onSelect: (choice: T | undefined) => void;
  } = $props();
</script>

<Card variant="smaller" width="fit">
  <Items {items} {selected} {onSelect} />
</Card>
