<script lang="ts">
  import Form from '@ampatspell/tiny/form/form.svelte';
  import Content from '@ampatspell/tiny/form/content/content.svelte';
  import type { ListItemEdit } from './list.svelte';

  let { editor }: { editor: ListItemEdit } = $props();
</script>

<Form size="wide">
  <Content>{editor.title}</Content>
</Form>
