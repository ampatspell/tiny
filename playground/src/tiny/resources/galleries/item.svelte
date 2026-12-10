<script lang="ts">
  import Label from '@ampatspell/tiny/list/item/label.svelte';
  import type { GallerySummary } from './galleries.remote';

  let { item }: { item: GallerySummary } = $props();
  let label = $derived(item.name);
  let description = $derived(item.permalink);
</script>

<Label {label} {description} />
