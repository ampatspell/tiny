<script lang="ts">
  import Fields from '@ampatspell/tiny/form/content/fields.svelte';
  import File from '@ampatspell/tiny/grid/file.svelte';
  import FilesGrid from '@ampatspell/tiny/files-grid/files-grid.svelte';
  import type { AspectRatio } from '@ampatspell/tiny/utils/aspect-ratio';
  import type { GalleryEdit } from './galleries.svelte';

  let { editor }: { editor: GalleryEdit } = $props();
  let name = $derived(editor.fields.record.name);
  let permalink = $derived(editor.fields.record.permalink);
  let aspectRatio = $derived(editor.fields.record.aspectRatio);
  let description = $derived(editor.fields.record.description);
  let layout = $derived(editor.layout);
</script>

<FilesGrid {layout} aspectRatio={aspectRatio.value as AspectRatio}>
  {#snippet general()}
    <Fields field={name} />
    <Fields field={permalink} />
    {#if !editor.isNew}
      <Fields field={aspectRatio} />
      <Fields field={description} />
    {/if}
  {/snippet}

  {#snippet item({ item, isSelected })}
    <File file={item.record.file.value} {isSelected} isDeleted={item.isDeleted} hasError={item.hasError} />
  {/snippet}

  {#snippet selected({ item })}
    <Fields field={item.record.file} />
    <Fields field={item.record.name} />
  {/snippet}
</FilesGrid>
