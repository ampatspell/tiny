<script lang="ts">
  import Icon from './icon.svelte';
  import TablerCheck from './icons/tabler--check.svelte';
  import TablerMinus from './icons/tabler--minus.svelte';
  import type { AriaAttributes } from 'svelte/elements';

  let uid = $props.id();

  let {
    id = uid,
    aria,
    isDisabled = false,
    isBusy = false,
    isPartial = false,
    value,
    onInput,
  }: {
    /** For a `<label for>` elsewhere to name it, such as a field's. */
    id?: string;
    /** For screen readers, such as a field's error, or its name, where no `<label>` gives it one. */
    aria?: AriaAttributes;
    /** Whether it can't be changed. @default false */
    isDisabled?: boolean;
    /** Whether what it does is running: it can't be changed. @default false */
    isBusy?: boolean;
    /** Whether only some of what it stands for is checked: shown instead of `value`, which a click still toggles. */
    isPartial?: boolean;
    /** Whether it's checked. */
    value: boolean | undefined;
    /** Called when it's clicked, with whether it's checked now. */
    onInput?: (value: boolean) => void;
  } = $props();

  let onchange = (e: Event) => {
    let input = e.target as HTMLInputElement;
    onInput?.(input.checked);
    // The browser has toggled it already, no longer partial: back to what the props say, if they didn't change
    input.checked = value ?? false;
    input.indeterminate = isPartial;
  };
</script>

<div class={['checkbox', { disabled: isDisabled, busy: isBusy }]}>
  <input
    {id}
    class="input"
    type="checkbox"
    disabled={isDisabled || isBusy}
    {...aria}
    checked={value ?? false}
    indeterminate={isPartial}
    {onchange}
  />
  <div class="mark">
    <Icon icon={isPartial ? TablerMinus : TablerCheck} size="small" />
  </div>
</div>

<style lang="scss">
  .checkbox {
    position: relative;
    flex: none;
    width: 18px;
    height: 18px;
    > .input {
      appearance: none;
      display: block;
      width: 100%;
      height: 100%;
      border: 1px solid var(--tiny-border-color);
      border-radius: 3px;
      background: var(--tiny-input-background-color);
      transition:
        0.15s ease-in-out opacity,
        0.1s ease-in-out background-color;
      &:is(:checked, :indeterminate) {
        border-color: transparent;
        background: var(--tiny-checked-background-color);
        /* Apart from the background */
        &:focus-visible {
          outline-offset: 1px;
        }
      }
    }
    > .mark {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--tiny-checked-color);
      opacity: 0;
      pointer-events: none;
      transition: 0.1s ease-in-out opacity;
    }
    > .input:is(:checked, :indeterminate) + .mark {
      opacity: 1;
    }
    &.busy {
      pointer-events: none;
    }
    &.disabled {
      pointer-events: none;
      > .input:is(:checked, :indeterminate) {
        opacity: 0.25;
      }
      /* The page's text, faded: the mark's own color is for a background that isn't */
      > .mark {
        color: var(--tiny-faded-color);
      }
      /* Filled, not faded: its border alone is too light to still show */
      > .input:not(:checked, :indeterminate) {
        background: color-mix(in srgb, var(--tiny-color) 5%, var(--tiny-input-background-color));
      }
    }
  }
</style>
