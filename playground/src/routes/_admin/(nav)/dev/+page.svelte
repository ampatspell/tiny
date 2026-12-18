<script lang="ts">
  import Checkbox from '@ampatspell/tiny/checkbox.svelte';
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
