<script lang="ts">
  import Page from '#lib/page/page.svelte';
  import type { Entity, EntityRow } from '../define';

  let { entity, label, row }: { entity: Entity; label: string; row: EntityRow } = $props();

  let Edit = $derived(entity.edit);
</script>

<Page {label}>
  <Edit {row} />
</Page>
