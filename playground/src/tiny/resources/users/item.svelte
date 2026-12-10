<script lang="ts">
  import Label from '@tiny/backend/list/item/label.svelte';
  import type { UserSummary } from './users.remote';

  let { item }: { item: UserSummary } = $props();
  let label = $derived(item.email);
</script>

<Label {label} />
