<script lang="ts">
  import Field from '#lib/fields/field.svelte';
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
</script>

{#if fields}
  <Row>
    {#each fields as field (field)}
      <Field {field} />
    {/each}
  </Row>
{:else if field}
  <Row>
    <Field {field} />
  </Row>
{/if}
