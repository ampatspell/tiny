<script lang="ts">
  import Tooltip from '#lib/floating/tooltip.svelte';
  import TablerInfoCircle from '#lib/icons/tabler--info-circle.svelte';
  import type { Snippet } from 'svelte';
  import Accessory from './accessory.svelte';
  import type { Field } from './models/field.svelte.ts';

  let {
    field,
    inputId,
    accessories,
    children,
  }: {
    field: Field;
    // The id of the field's input, which its label then names, and focuses when clicked
    inputId?: string;
    // Controls of the field's own, such as a markdown field's Preview, at the end of its header
    accessories?: Snippet;
    children?: Snippet;
  } = $props();

  let label = $derived(field.label);
  let isRequired = $derived(field.isRequired);
  let description = $derived(field.description);
  let error = $derived(field.touched.error);
</script>

<div class="field">
  {#if label || accessories}
    <div class="header" class:has-error={!!error}>
      <div class="content">
        {#if label && inputId}
          <label class="label" for={inputId}>{label}</label>
        {:else if label}
          <div class="label">{label}</div>
        {/if}
        {#if isRequired}
          <Tooltip label="Required">
            <div class="required">*</div>
          </Tooltip>
        {/if}
      </div>
      {#if error}
        <div class="error" title={error}>{error}</div>
      {/if}
      {#if description}
        <Accessory label={description} icon={TablerInfoCircle} />
      {/if}
      {#if accessories}
        <div class="accessories">{@render accessories()}</div>
      {/if}
    </div>
  {/if}
  <div class="content">{@render children?.()}</div>
</div>

<style lang="scss">
  .field {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
    cursor: default;
    user-select: none;
    min-width: 0;
    > .header {
      display: flex;
      flex-direction: row;
      align-items: center;
      font-size: var(--tiny-font-size-small);
      gap: 5px;
      > .content {
        flex: 1;
        display: flex;
        flex-direction: row;
        gap: 2px;
        min-width: 0;
        > .label {
          white-space: nowrap;
          text-overflow: ellipsis;
          overflow: hidden;
        }
      }
      /* The error gives way when both don't fit, such as in a half-width field: it's whole in its `title` */
      &.has-error > .content {
        flex: 0 0 auto;
        max-width: 60%;
      }
      > .error {
        margin-left: auto;
        min-width: 0;
        white-space: nowrap;
        text-overflow: ellipsis;
        overflow: hidden;
        color: var(--tiny-critical-color);
      }
      > .accessories {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 2px;
      }
    }
    > .content {
      display: flex;
      flex-direction: column;
    }
  }
</style>
