<script lang="ts">
  import Form from '@ampatspell/tiny/form/form.svelte';
  import Content from '@ampatspell/tiny/form/content/content.svelte';
  import type { __Name__Edit } from './__name__.svelte';

  let { editor }: { editor: __Name__Edit } = $props();
</script>

<Form size="wide">
  <Content>{editor.title}</Content>
</Form>
