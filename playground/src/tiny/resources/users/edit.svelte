<script lang="ts">
  import Form from '@tiny/backend/form/form.svelte';
  import Content from '@tiny/backend/form/content/content.svelte';
  import Fields from '@tiny/backend/form/content/fields.svelte';
  import type { UserEdit } from './editor.svelte';

  let { editor }: { editor: UserEdit } = $props();
  let email = $derived(editor.fields.record.email);
  let password = $derived(editor.fields.record.password);
</script>

<Form>
  <Content>
    <Fields field={email} />
    <Fields field={password} />
  </Content>
</Form>
