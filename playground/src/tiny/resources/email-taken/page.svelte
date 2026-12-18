<script lang="ts">
  import Form from '@ampatspell/tiny/form/form.svelte';
  import Content from '@ampatspell/tiny/form/content/content.svelte';
  import Fields from '@ampatspell/tiny/form/content/fields.svelte';
  import type { EmailTakenEdit } from './email-taken.svelte';

  let { editor }: { editor: EmailTakenEdit } = $props();
  let email = $derived(editor.fields.record.email);
</script>

<Form>
  <Content>
    <Fields field={email} />
  </Content>
</Form>
