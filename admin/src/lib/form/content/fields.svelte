<script lang="ts">
  import Field from '#lib/fields/field.svelte';
  import type { Field as FieldType } from '#lib/fields/models/field.svelte.js';
  import Row from '#lib/form/content/row.svelte';

  type Props =
    | {
        field: FieldType;
      }
    | {
        fields: FieldType[];
      };

  let props: Props = $props();
</script>

{#if 'fields' in props}
  <Row>
    {#each props.fields as field (field)}
      <Field {field} />
    {/each}
  </Row>
{:else if 'field' in props}
  <Row>
    <Field field={props.field} />
  </Row>
{/if}
