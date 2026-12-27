<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import Content from '../../form/content/content.svelte';
  import Rejection from '../../form/content/rejection.svelte';
  import Form from '../../form/form.svelte';
  import Header from '../../header/header.svelte';
  import Title from '../../header/title.svelte';
  import type { FilesGridLayout, FilesGridEntry, FilesGridDefinitions } from '../layout.svelte.ts';
  import type { Snippet } from 'svelte';

  // No file is selected: the form's own fields, and why the files as a whole couldn't be saved
  let { layout, general }: { layout: FilesGridLayout<T, R>; general?: Snippet } = $props();

  let field = $derived(layout.field);
</script>

<Header>
  <Title label="Details" />
</Header>

<Form size="fill">
  <Content>
    <Rejection model={field} />
    {@render general?.()}
  </Content>
</Form>
