<script lang="ts" generics="T extends FilesGridEntry, R extends FilesGridDefinitions">
  import Header from '../../header/header.svelte';
  import Title from '../../header/title.svelte';
  import TablerPhoto from '../../icons/tabler--photo.svelte';
  import Placeholder from '../../placeholder.svelte';
  import type { FilesGridLayout, FilesGridEntry, FilesGridDefinitions } from '../layout.svelte.ts';

  // Several files are selected: how many
  let { layout }: { layout: FilesGridLayout<T, R> } = $props();

  let selection = $derived(layout.selection);
  let label = $derived(`${selection.length} images selected`);
</script>

<Header>
  <Title label="Images" />
</Header>

<Placeholder icon={TablerPhoto} {label} />
