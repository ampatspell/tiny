<script lang="ts">
  import type { ResourceListItemProps } from '@ampatspell/tiny/resources/list.svelte';
  import type { __Name__List } from './__name__.svelte';
  import type { __Item__Summary } from './__name__.remote';
  import { isTruthy } from '@ampatspell/tiny/utils/array';
  import Label from '@ampatspell/tiny/list/item/label.svelte';

  let { item }: ResourceListItemProps<__Item__Summary, __Name__List> = $props();

  let label = $derived([`#${item.number}`, item.caption].filter(isTruthy).join(' – '));
  let description = $derived(item.date);
</script>

<Label {label} {description} />
