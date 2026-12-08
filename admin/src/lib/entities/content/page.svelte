<script lang="ts">
  import Form from '#lib/form/form.svelte';
  import Json from '#lib/json.svelte';
  import Page from '#lib/page/page.svelte';
  import Section from '#lib/page/section.svelte';
  import type { EntityRow } from '../define';

  let { label, row }: { label: string; row: EntityRow } = $props();
</script>

<Page {label}>
  <Section>
    <Form>
      <Json data={row} />
    </Form>
  </Section>
</Page>
