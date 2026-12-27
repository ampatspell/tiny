<script lang="ts">
  import Content from '@ampatspell/tiny/form/content/content.svelte';
  import Form from '@ampatspell/tiny/form/form.svelte';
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

<!-- A new gallery has only what's needed to add it: the rest, its photos included, is edited once it's there -->
{#if editor.isNew}
  <Form>
    <Content>
      <Fields field={name} />
      <Fields field={permalink} />
    </Content>
  </Form>
{:else}
  <FilesGrid {layout} aspectRatio={aspectRatio.value as AspectRatio}>
    {#snippet general()}
      <Fields field={name} />
      <Fields field={permalink} />
      <Fields field={aspectRatio} />
      <Fields field={description} />
    {/snippet}

    {#snippet item({ item, isSelected })}
      <File file={item.record.file.value} {isSelected} isDeleted={item.isDeleted} hasError={item.hasError} />
    {/snippet}

    {#snippet selected({ item })}
      <Fields field={item.record.file} />
      <Fields field={item.record.name} />
    {/snippet}
  </FilesGrid>
{/if}
