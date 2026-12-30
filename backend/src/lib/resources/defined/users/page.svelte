<script lang="ts">
  import Form from '#lib/form/form.svelte';
  import Content from '#lib/form/content/content.svelte';
  import Fields from '#lib/form/content/fields.svelte';
  import type { UserEditor } from './users.svelte';

  let { editor }: { editor: UserEditor } = $props();
  let email = $derived(editor.fields.record.email);
  let fullName = $derived(editor.fields.record.fullName);
  let password = $derived(editor.fields.record.password);
  let role = $derived(editor.fields.record.role);
</script>

<Form>
  <Content>
    <Fields field={fullName} />
    <Fields field={email} />
    <Fields field={password} />
    <Fields field={role} />
  </Content>
</Form>
