<script lang="ts">
  import type { EntityRow } from '#lib/entities/define.js';
  import { withDataFields } from '#lib/fields/index.svelte.js';
  import Content from '#lib/form/content/content.svelte';
  import Fields from '#lib/form/content/fields.svelte';
  import Form from '#lib/form/form.svelte';
  import Page from '#lib/page/page.svelte';
  import Section from '#lib/page/section.svelte';

  let data: Omit<EntityRow<'users'>, 'created_at' | 'updated_at'> = {
    id: 'qiuoipwqueqouei',
    email: 'ampatspell@gmail.com',
    password_hash: 'qwe',
  };

  let fields = withDataFields({ data }).define(({ string }) => {
    return {
      email: string('email'),
      password_hash: string('password_hash'),
    };
  });

  let editable = fields.asEditable({});
</script>

<Page label="Dev">
  <Section>
    <Form>
      <Content>
        <Fields field={editable.fields.email} />
        <Fields field={editable.fields.password_hash} />
      </Content>
    </Form>
  </Section>
</Page>
