<script lang="ts">
  import Form from '@tiny/admin/form/form.svelte';
  import Content from '@tiny/admin/form/content/content.svelte';
  import Fields from '@tiny/admin/form/content/fields.svelte';
  import Section from '@tiny/admin/page/section.svelte';
  import Grid from '@tiny/admin/grid/grid.svelte';
  import File from '@tiny/admin/grid/file.svelte';
  import SplitView from '@tiny/admin/split-view.svelte';
  import type { GalleryEdit } from './editor.svelte';
  import type { AspectRatio } from '@tiny/admin/utils/aspect-ratio';
  import { images } from '@tiny/admin/utils/utils';
  import Selection from './selection.svelte';

  let { editor }: { editor: GalleryEdit } = $props();
  let name = $derived(editor.fields.record.name);
  let permalink = $derived(editor.fields.record.permalink);
  let files = $derived(editor.fields.record.files);
  let models = $derived(files?.items ?? []);

  type Item = (typeof models)[number];

  let selected = $state<Item>();

  let onSelect = (item: Item | undefined) => {
    selected = item;
  };

  let onDrop = $derived(editor.onFiles);
  let aspectRatio = $derived<AspectRatio>('3x2');
  let accept = $derived(images);
</script>

<SplitView variant="wide">
  {#snippet sidebar()}
    <Section>
      <Form size="fill">
        <Content>
          <Fields field={name} />
          <Fields field={permalink} />
        </Content>
      </Form>
    </Section>
    <Selection />
  {/snippet}
  {#if files}
    <Section title="Files" height="fill">
      <Grid {models} {aspectRatio} {selected} {onSelect} {accept} {onDrop}>
        {#snippet children({ model, isSelected })}
          <File file={model.record.file.value} {isSelected} isDeleted={model.isDeleted} />
        {/snippet}
      </Grid>
    </Section>
  {/if}
</SplitView>
