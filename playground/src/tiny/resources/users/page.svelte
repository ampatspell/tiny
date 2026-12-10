<script lang="ts">
  import Form from '@ampatspell/tiny/form/form.svelte';
  import Content from '@ampatspell/tiny/form/content/content.svelte';
  import Fields from '@ampatspell/tiny/form/content/fields.svelte';
  import type { UserEdit } from './editor.svelte';

  let { editor }: { editor: UserEdit } = $props();
  let email = $derived(editor.fields.record.email);
  let password = $derived(editor.fields.record.password);
  let role = $derived(editor.fields.record.role);
</script>

<Form>
  <Content>
    <Fields field={email} />
    <Fields field={password} />
    <Fields field={role} />
  </Content>
</Form>
