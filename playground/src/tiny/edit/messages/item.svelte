<script lang="ts">
  import Label from '@tiny/admin/list/item/label.svelte';
  import type { MessageSummary } from './messages.remote';

  let { item }: { item: MessageSummary } = $props();
</script>

<Label label={item.message} description={item.id} />
