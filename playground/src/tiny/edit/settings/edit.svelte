<script lang="ts">
  import type { SettingsEdit } from './editor.svelte';
  import Form from '@tiny/admin/form/form.svelte';
  import Content from '@tiny/admin/form/content/content.svelte';

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let { editor }: { editor: SettingsEdit } = $props();
</script>

<Form>
  <Content>Settings edit.svelte</Content>
</Form>
