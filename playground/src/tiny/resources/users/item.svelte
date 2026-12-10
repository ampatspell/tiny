<script lang="ts">
  import Label from '@ampatspell/tiny-backend/list/item/label.svelte';
  import type { User } from './users.remote';

  let { item }: { item: User } = $props();
  let label = $derived(item.email);
  let description = $derived(item.role);
</script>

<Label {label} {description} />
