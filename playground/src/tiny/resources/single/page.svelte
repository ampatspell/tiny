<script lang="ts">
  import Form from '@ampatspell/tiny/form/form.svelte';
  import Content from '@ampatspell/tiny/form/content/content.svelte';
  import type { SingleEdit } from './single.svelte';

  let { editor }: { editor: SingleEdit } = $props();
</script>

<Form size="wide">
  <Content>{editor.title}</Content>
</Form>
