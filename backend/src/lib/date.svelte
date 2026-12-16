<script lang="ts">
  import Month from './calendar/month/picker/month.svelte';
  import Card from './card.svelte';
  import Chevron from './dropdown/content/chevron.svelte';
  import Clickable from './dropdown/content/clickable.svelte';
  import Item from './dropdown/content/item.svelte';
  import Label from './dropdown/content/label.svelte';
  import { basic } from './floating/position';
  import { isTruthy } from './utils/array';

  let {
    name,
    date,
    onUpdate: _onUpdate,
  }: {
    // What it's the date of, for screen readers
    name?: string;
    date: Temporal.PlainDate | undefined;
    onUpdate: (date: Temporal.PlainDate) => void;
  } = $props();

  let onUpdate = (close: () => void) => {
    return (date: Temporal.PlainDate) => {
      _onUpdate(date);
      close();
    };
  };

  let label = $derived.by(() => {
    if (date) {
      return date.toJSON();
    }
  });

  let spoken = $derived([name, label ?? 'None'].filter(isTruthy).join(': '));

  let position = basic({
    offset: {
      mainAxis: 3,
    },
  });
</script>

<Clickable {position}>
  {#snippet content({ close })}
    <Card variant="smaller" width="fit">
      <Month {date} onUpdate={onUpdate(close)} />
    </Card>
  {/snippet}
  {#snippet children({ open, isOpen })}
    <Item name={spoken} {isOpen} onClick={open} variant="bordered">
      <Label {label} />
      <Chevron {isOpen} />
    </Item>
  {/snippet}
</Clickable>
