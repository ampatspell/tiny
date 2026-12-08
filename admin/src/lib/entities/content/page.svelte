<script lang="ts">
  import Page from '#lib/page/page.svelte';
  import { getter } from '#lib/utils/options.svelte.js';
  import type { Entity, EntityRow } from '../define';

  let { entity, label, row }: { entity: Entity; label: string; row: EntityRow } = $props();

  let editor = $derived(new entity.edit({ isNew: false, data: getter(() => row) }));
  let Edit = $derived(editor.component);
</script>

<Page {label}>
  <Edit edit={editor} />
</Page>
