<script lang="ts">
  import Content from '../../form/content/content.svelte';
  import Form from '../../form/form.svelte';
  import type { Snippet } from 'svelte';

  // No file is selected, or there are none yet: the form's own fields
  let { children }: { children: Snippet } = $props();
</script>

<Form size="fill">
  <Content>
    {@render children()}
  </Content>
</Form>
