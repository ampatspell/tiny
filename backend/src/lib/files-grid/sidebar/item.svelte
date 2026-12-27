<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import Content from '../../form/content/content.svelte';
  import Rejection from '../../form/content/rejection.svelte';
  import Form from '../../form/form.svelte';
  import Header from '../../header/header.svelte';
  import Title from '../../header/title.svelte';
  import type { ArrayFieldItem } from '../../fields/fields/array.svelte.ts';
  import type { FilesGridEntry, FilesGridDefinitions, FilesGridSelected } from '../layout.svelte.ts';
  import type { Snippet } from 'svelte';

  // One file is selected: its fields
  let {
    item,
    selected,
  }: {
    item: ArrayFieldItem<T, R>;
    selected?: Snippet<[FilesGridSelected<T, R>]>;
  } = $props();
</script>

<Header>
  <Title label="Image" />
</Header>

<Form size="fill">
  <Content>
    <Rejection model={item} />
    {@render selected?.({ item, record: item.record })}
  </Content>
</Form>
