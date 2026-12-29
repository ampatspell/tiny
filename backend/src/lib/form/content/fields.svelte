<script lang="ts">
  import Field from '#lib/fields/field.svelte';
  import { StringField } from '#lib/fields/fields/string.svelte.js';
  import type { Field as FieldType } from '#lib/fields/models/field.svelte.js';
  import Row from '#lib/form/content/row.svelte';

  type Props =
    | {
        /** One of the editor's fields, such as `editor.fields.record.title`. */
        field: FieldType;
      }
    | {
        /** Some of the editor's fields, in a row. */
        fields: FieldType[];
      };

  let props: Props = $props();
  let fields = $derived('fields' in props ? props.fields : undefined);
  let field = $derived('field' in props ? props.field : undefined);
  let height = $derived.by<'regular' | 'fill'>(() => {
    let all = fields ?? [field];
    let isFill = all.some((field) => field instanceof StringField && field.height === 'fill');
    return isFill ? 'fill' : 'regular';
  });
</script>

{#if fields}
  <Row {height}>
    {#each fields as field (field)}
      <Field {field} />
    {/each}
  </Row>
{:else if field}
  <Row {height}>
    <Field {field} />
  </Row>
{/if}
