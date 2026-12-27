<script lang="ts">
  import Fields from '@ampatspell/tiny/form/content/fields.svelte';
  import type { GalleryEditor } from './galleries.svelte';

  // What's needed to add a gallery: the rest, its photos included, is edited once it's there
  let { editor }: { editor: GalleryEditor } = $props();
  let name = $derived(editor.fields.record.name);
  let permalink = $derived(editor.fields.record.permalink);
</script>

<Fields field={name} />
<Fields field={permalink} />
