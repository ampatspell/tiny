<script lang="ts">
  import Button from '#lib/button/button.svelte';
  import { withDataFields } from '#lib/fields/index.svelte.js';
  import { type UniversalFile } from '#lib/files.svelte.js';
  import Actions from '#lib/form/actions.svelte';
  import Content from '#lib/form/content/content.svelte';
  import Fields from '#lib/form/content/fields.svelte';
  import Form from '#lib/form/form.svelte';
  import { uploadFile } from './dev.remote';

  let data: { file: UniversalFile | undefined } = {
    file: undefined,
  };

  const fields = withDataFields({ data }).define(({ file }) => {
    return {
      file: file('file', { variant: '' }),
    };
  });

  let onSubmit = async () => {
    let file = fields.serialized.all.file.file;
    if (file) {
      let res = await uploadFile({ file });
      console.log(res);
    }
  };
</script>

<Form {onSubmit}>
  <Content>
    <Fields field={fields.record.file} />
    <Actions>
      <Button type="submit" label="Upload" />
    </Actions>
  </Content>
</Form>
