<script lang="ts">
  import type { ResourceListItemProps } from '@ampatspell/tiny/resources/define';
  import type { __Name__Summary } from './__name__.remote';
  import { isTruthy } from '@ampatspell/tiny/utils/array';
  import Label from '@ampatspell/tiny/list/item/label.svelte';

  let { item }: ResourceListItemProps<__Name__Summary> = $props();

  let label = $derived([`#${item.number}`, item.caption].filter(isTruthy).join(' – '));
  let description = $derived(item.date);
</script>

<Label {label} {description} />
