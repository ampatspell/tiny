<script lang="ts">
  import Form from '@ampatspell/tiny/form/form.svelte';
  import Content from '@ampatspell/tiny/form/content/content.svelte';
  import type { __Item__Editor } from './__name__.svelte';

  let { editor }: { editor: __Item__Editor } = $props();
</script>

<Form size="wide">
  <Content>{editor.title}</Content>
</Form>
