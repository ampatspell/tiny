<script lang="ts">
  import Fields from '@ampatspell/tiny-backend/form/content/fields.svelte';
  import File from '@ampatspell/tiny-backend/grid/file.svelte';
  import FilesGrid from '@ampatspell/tiny-backend/files-grid/files-grid.svelte';
  import type { GalleryEdit } from './editor.svelte';

  let { editor }: { editor: GalleryEdit } = $props();
  let name = $derived(editor.fields.record.name);
  let permalink = $derived(editor.fields.record.permalink);
  let layout = $derived(editor.layout);
</script>

<FilesGrid {layout}>
  {#snippet general()}
    <Fields field={name} />
    <Fields field={permalink} />
  {/snippet}

  {#snippet item({ item, isSelected })}
    <File file={item.record.file.value} {isSelected} isDeleted={item.isDeleted} />
  {/snippet}

  {#snippet selected({ item })}
    <Fields field={item.record.file} />
    <Fields field={item.record.name} />
  {/snippet}
</FilesGrid>
