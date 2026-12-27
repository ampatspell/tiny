<script lang="ts">
  import Fields from '@ampatspell/tiny/form/content/fields.svelte';
  import File from '@ampatspell/tiny/grid/file.svelte';
  import FilesGrid from '@ampatspell/tiny/files-grid/files-grid.svelte';
  import type { GalleryEditor } from './galleries.svelte';

  let { editor }: { editor: GalleryEditor } = $props();
  let name = $derived(editor.fields.record.name);
  let permalink = $derived(editor.fields.record.permalink);
  let aspectRatio = $derived(editor.fields.record.aspectRatio);
  let description = $derived(editor.fields.record.description);
  let layout = $derived(editor.layout);
</script>

<FilesGrid {layout} {aspectRatio}>
  {#snippet general()}
    <Fields field={name} />
    <Fields field={permalink} />
    <Fields field={aspectRatio} />
    <Fields field={description} />
  {/snippet}

  {#snippet item({ record, ...state })}
    <File file={record.file} {...state} />
  {/snippet}

  {#snippet selected({ record })}
    <Fields field={record.file} />
    <Fields field={record.name} />
  {/snippet}
</FilesGrid>
