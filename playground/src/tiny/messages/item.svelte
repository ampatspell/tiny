<script lang="ts">
  import Label from '@tiny/admin/list/item/label.svelte';
  import type { MessageSummary } from './messages.remote';

  let { item }: { item: MessageSummary } = $props();
  let label = $derived(item.message);
  let description = $derived(item.id);
</script>

<Label {label} {description} />
