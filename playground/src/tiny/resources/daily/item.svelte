<script lang="ts">
  import type { ResourceListItemProps } from '@ampatspell/tiny/resources/list.svelte';
  import type { DailyList } from './daily.svelte';
  import type { DailySummary } from './daily.remote';
  import { isTruthy } from '@ampatspell/tiny/utils/array';
  import Label from '@ampatspell/tiny/list/item/label.svelte';

  let { item }: ResourceListItemProps<DailySummary, DailyList> = $props();

  let label = $derived([`#${item.number}`, item.caption].filter(isTruthy).join(' – '));
  let description = $derived(item.date);
</script>

<Label {label} {description} />
