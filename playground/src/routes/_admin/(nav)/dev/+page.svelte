<script lang="ts">
  import Checkbox from '@ampatspell/tiny/checkbox.svelte';
  import { withDataFields } from '@ampatspell/tiny/fields/index.svelte';
  import Content from '@ampatspell/tiny/form/content/content.svelte';
  import Fields from '@ampatspell/tiny/form/content/fields.svelte';
  import Form from '@ampatspell/tiny/form/form.svelte';
  import Page from '@ampatspell/tiny/page/page.svelte';
  import Section from '@ampatspell/tiny/page/section.svelte';

  // The admin's components in each of their states
  let checked = $state(true);
  let unchecked = $state(false);
  let some = $state({ first: true, second: false });

  let all = $derived(some.first && some.second);
  let isPartial = $derived(some.first !== some.second);

  let onAll = (value: boolean) => {
    some.first = value;
    some.second = value;
  };

  let data = { name: 'A gallery', isPublic: true, isAccepted: false };
  let fields = withDataFields({ data }).define(({ string, boolean }) => ({
    name: string('name'),
    isPublic: boolean('isPublic', { description: 'Whether anyone can see it' }),
    isAccepted: boolean('isAccepted', {
      validator: { isRequired: true, validate: (value) => (value ? undefined : 'Has to be checked') },
    }),
  }));
  fields.touch();

  let { name, isPublic, isAccepted } = $derived(fields.record);
</script>

<Page label="Dev">
  <Section title="Checkbox">
    <div class="checkboxes">
      <label class="row"><Checkbox value={checked} onInput={(value) => (checked = value)} />Checked</label>
      <label class="row"><Checkbox value={unchecked} onInput={(value) => (unchecked = value)} />Not checked</label>
      <label class="row">
        <Checkbox value={all} {isPartial} onInput={onAll} />Partially checked, until both below are the same
      </label>
      <div class="nested">
        <label class="row"><Checkbox value={some.first} onInput={(value) => (some.first = value)} />First</label>
        <label class="row"><Checkbox value={some.second} onInput={(value) => (some.second = value)} />Second</label>
      </div>
      <label class="row"><Checkbox value={true} isDisabled />Disabled, checked</label>
      <label class="row"><Checkbox value={false} isDisabled />Disabled, not checked</label>
      <label class="row"><Checkbox value={false} isPartial isDisabled />Disabled, partially checked</label>
    </div>
  </Section>
  <Section title="Boolean field">
    <Form>
      <Content>
        <Fields fields={[name, isPublic]} />
        <Fields field={isAccepted} />
      </Content>
    </Form>
  </Section>
</Page>

<style lang="scss">
  .checkboxes,
  .nested {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .checkboxes {
    padding: 5px 10px 10px 10px;
  }
  .nested {
    padding-left: 24px;
  }
  .row {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 6px;
    max-width: max-content;
    font-size: var(--tiny-font-size-medium);
    user-select: none;
  }
</style>
