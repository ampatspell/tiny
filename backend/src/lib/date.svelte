<script lang="ts">
  import type { AriaAttributes } from 'svelte/elements';
  import Month from './calendar/month/picker/month.svelte';
  import Card from './card.svelte';
  import Chevron from './dropdown/content/chevron.svelte';
  import Clickable from './dropdown/content/clickable.svelte';
  import Item from './dropdown/content/item.svelte';
  import Label from './dropdown/content/label.svelte';
  import { basic } from './floating/position';
  import { labelOf } from './utils/aria';
  import { withValue } from './utils/string';

  let {
    aria,
    date,
    onUpdate: _onUpdate,
  }: {
    // For screen readers, such as a field's error; its name, such as a field's label, is read with the value
    aria?: AriaAttributes;
    date: Temporal.PlainDate | undefined;
    onUpdate: (date: Temporal.PlainDate) => void;
  } = $props();

  let onUpdate = (close: () => void) => {
    return (date: Temporal.PlainDate) => {
      _onUpdate(date);
      close();
    };
  };

  let text = $derived(date?.toJSON());
  let name = $derived(withValue(labelOf(aria), text));

  let position = basic({
    offset: {
      mainAxis: 3,
    },
  });
</script>

<Clickable {position}>
  {#snippet content({ close })}
    <Card variant="smaller" width="fit">
      <Month {date} onUpdate={onUpdate(close)} autofocus />
    </Card>
  {/snippet}
  {#snippet children({ open, isOpen })}
    <Item aria={{ ...aria, 'aria-label': name, 'aria-expanded': isOpen }} onClick={open} variant="bordered">
      <Label label={text} />
      <Chevron {isOpen} />
    </Item>
  {/snippet}
</Clickable>
