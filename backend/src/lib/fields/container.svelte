<script lang="ts">
  import Tooltip from '#lib/floating/tooltip.svelte';
  import TablerInfoCircle from '#lib/icons/tabler--info-circle.svelte';
  import type { Snippet } from 'svelte';
  import Accessory from './accessory.svelte';
  import type { Field } from './models/field.svelte.ts';

  let {
    field,
    id,
    height = 'regular',
    accessories,
    children,
  }: {
    field: Field;
    // The id of the field's input, which its label then names, and focuses when clicked
    id?: string;
    // `fill` takes up the height that the row has, for an input that does
    height?: 'regular' | 'fill';
    // Controls of the field's own, such as a markdown field's Preview, at the end of its header
    accessories?: Snippet;
    children?: Snippet;
  } = $props();

  let label = $derived(field.label);
  let isRequired = $derived(field.isRequired);
  let description = $derived(field.description);
  let error = $derived(field.touched.error);
</script>

<div class={['field', `height-${height}`]}>
  {#if label || accessories}
    <div class="header">
      <div class="content">
        {#if label}
          <label class="label" for={id}>{label}</label>
        {/if}
        {#if isRequired}
          <Tooltip label="Required">
            <div class="required">*</div>
          </Tooltip>
        {/if}
      </div>
      {#if error}
        <div class="error">
          <Tooltip label={error} variant="fill">
            <div class="text">{error}</div>
          </Tooltip>
        </div>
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
        flex: 1 1 auto;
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
      > .error {
        /* What the label leaves, up to all of it, but never less than enough to point at for its tooltip */
        flex: 1000 0 26px;
        min-width: 0;
        max-width: max-content;
        color: var(--tiny-critical-color);
        .text {
          white-space: nowrap;
          text-overflow: ellipsis;
          overflow: hidden;
        }
      }
      > .accessories {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 5px;
      }
    }
    > .content {
      display: flex;
      flex-direction: column;
    }
    &.height-fill > .content {
      flex: 1 0 auto;
    }
  }
</style>
