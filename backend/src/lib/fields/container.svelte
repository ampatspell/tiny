<script lang="ts">
  import Tooltip from '#lib/floating/tooltip.svelte';
  import TablerInfoCircle from '#lib/icons/tabler--info-circle.svelte';
  import { isTruthy } from '#lib/utils/array.js';
  import type { Snippet } from 'svelte';
  import type { AriaAttributes } from 'svelte/elements';
  import Accessory from './accessory.svelte';
  import type { Field } from './models/field.svelte.ts';

  let uid = $props.id();

  let {
    field,
    id,
    height = 'regular',
    accessories,
    children,
  }: {
    field: Field;
    // The id of the field's input, which its label then names, and focuses when clicked. Without it, its control is a
    // button
    id?: string;
    // `fill` takes up the height that the row has, for an input that does
    height?: 'regular' | 'fill';
    // Controls of the field's own, such as a markdown field's Preview, at the end of its header
    accessories?: Snippet;
    // The field's control, given what tells screen readers the rest of the header
    children?: Snippet<[{ aria: AriaAttributes }]>;
  } = $props();

  let label = $derived(field.label);
  let isRequired = $derived(field.isRequired);
  let description = $derived(field.description);
  let error = $derived(field.touched.error);
  let hasHeader = $derived(!!label || !!accessories);

  let ids = { required: `${uid}-required`, error: `${uid}-error`, description: `${uid}-description` };

  // An input is required and invalid by itself, and the label is tied to it. A button, such as a dropdown's, can't be
  // either: its description says so
  let aria = $derived.by<AriaAttributes>(() => {
    const describedBy = (...shown: (string | false)[]) => {
      if (!hasHeader) {
        return undefined;
      }
      return shown.filter(isTruthy).join(' ') || undefined;
    };
    const rest = [!!error && ids.error, !!description && ids.description];
    if (id) {
      return {
        'aria-describedby': describedBy(...rest),
        'aria-required': isRequired || undefined,
        'aria-invalid': !!error || undefined,
      };
    }
    return {
      'aria-label': label,
      'aria-describedby': describedBy(isRequired && ids.required, ...rest),
    };
  });
</script>

<div class={['field', `height-${height}`]}>
  {#if hasHeader}
    <div class="header">
      <div class="content">
        {#if label}
          <label class="label" for={id}>{label}</label>
        {/if}
        {#if isRequired}
          <Tooltip label="Required">
            <div id={ids.required} class="required" role="img" aria-label="Required">*</div>
          </Tooltip>
        {/if}
      </div>
      {#if error}
        <div class="error">
          <Tooltip label={error} variant="fill">
            <div id={ids.error} class="text">{error}</div>
          </Tooltip>
        </div>
      {/if}
      {#if description}
        <Accessory id={ids.description} label={description} icon={TablerInfoCircle} />
      {/if}
      {#if accessories}
        <div class="accessories">{@render accessories()}</div>
      {/if}
    </div>
  {/if}
  <div class="content">{@render children?.({ aria })}</div>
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
