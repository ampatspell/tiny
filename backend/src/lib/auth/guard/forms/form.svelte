<script lang="ts">
  import Button from '#lib/button/button.svelte';
  import Center from '#lib/center.svelte';
  import Actions from '#lib/form/actions.svelte';
  import Content from '#lib/form/content/content.svelte';
  import Fields from '#lib/form/content/fields.svelte';
  import Label from '#lib/form/content/label.svelte';
  import TinyForm from '#lib/form/form.svelte';
  import Header from '#lib/form/header.svelte';
  import type { UseForm } from './model.svelte';

  let {
    title,
    model,
    secondary,
  }: {
    title: string;
    model: UseForm;
    // The other form, if there's one to go to
    secondary?: { label: string; onClick: () => void };
  } = $props();
</script>

<Center>
  <TinyForm size="small" onSubmit={model.perform}>
    <Header {title}>
      <Label value={model.error} />
    </Header>
    <Content>
      <Fields field={model.fields.email} />
      <Fields field={model.fields.password} />
    </Content>
    <Actions alignment={secondary ? 'space-between' : 'right'}>
      {#if secondary}
        <Button size="small" variant="link" label={secondary.label} onClick={secondary.onClick} />
      {/if}
      <Button size="small" type="submit" label={title} />
    </Actions>
  </TinyForm>
</Center>
