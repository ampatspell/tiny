<script module lang="ts">
  /** A line of text, a few lines, or a password. */
  export type InputType = 'text' | 'textarea' | 'password';
  /** How an input looks: with a border, or without. */
  export type InputVariant = 'regular' | 'borderless';
  /** What the browser may fill it in with. */
  export type InputAutocomplete = 'off' | 'email' | 'current-password' | 'new-password';

  /** How many lines tall a textarea is, or `fill` for what the flex column it's in has left. */
  export type InputRows = number | 'fill';

  /**
   * How many lines tall a textarea of `rows` is, at least that if it's `fill`.
   *
   * @internal
   */
  export const linesFor = (rows: InputRows | undefined) => {
    return typeof rows === 'number' ? rows : 6;
  };
</script>

<script lang="ts">
  import type { AriaAttributes } from 'svelte/elements';
  import { onKeyReleased } from './utils/focus.ts';

  let uid = $props.id();

  let {
    id = uid,
    aria,
    isDisabled,
    isBusy,
    type = 'text',
    variant = 'regular',
    rows,
    value,
    placeholder,
    autofocus,
    autocomplete = 'off',
    onEnter,
    onInput,
    onBlur,
  }: {
    /** For a `<label for>` elsewhere to name it, such as a field's. */
    id?: string;
    /** For screen readers, such as a field's error, or its name, where no `<label>` gives it one. */
    aria?: AriaAttributes;
    /** Whether it can't be edited. */
    isDisabled?: boolean;
    /** Whether what it's for is running: it can't be edited. */
    isBusy?: boolean;
    /** @default 'text' */
    type?: InputType;
    /** @default 'regular' */
    variant?: InputVariant;
    /** A textarea's. @default 6 */
    rows?: InputRows;
    /** Its text. */
    value: string | undefined;
    /** Shown while it's empty. */
    placeholder?: string;
    /** Whether it has the focus as it's shown. */
    autofocus?: boolean;
    /** @default 'off' */
    autocomplete?: InputAutocomplete;
    /** Called when Enter is pressed, but in a textarea, with its text. */
    onEnter?: (value: string) => void;
    /** Called at each change, with its text. */
    onInput?: (value: string) => void;
    /** Called when it loses the focus, with its text. */
    onBlur?: (value: string) => void;
  } = $props();

  let multiline = $derived(type === 'textarea');
  let isFill = $derived(rows === 'fill');
  let lines = $derived(linesFor(rows));

  let initial: string | undefined;

  let targetAsInput = (e: Event) => {
    return e.target as HTMLInputElement;
  };

  let onKey = onKeyReleased((e) => {
    let input = targetAsInput(e);
    if (e.key === 'Enter') {
      if (!multiline) {
        onEnter?.(input.value);
        input.blur();
      }
    } else if (e.key === 'Escape') {
      let value = initial ?? '';
      onInput?.(value);
      input.value = value;
      input.blur();
    }
  });

  let onfocus = () => {
    initial = value;
  };

  let onblur = (e: Event) => {
    let input = targetAsInput(e);
    // Removing a focused input blurs it too, while Svelte is still running what `value` is derived from, such as a query
    // that failed as the item was deleted: reading it then throws. After that, the input is gone, with nothing to update
    queueMicrotask(() => {
      if (input.isConnected) {
        onBlur?.(input.value);
        input.value = value ?? initial ?? '';
      }
    });
  };

  let oninput = (e: Event) => {
    let input = targetAsInput(e);
    onInput?.(input.value);
  };

  let disabled = $derived(isDisabled);
  let element = $state<HTMLTextAreaElement | HTMLInputElement>();

  $effect(() => {
    if (autofocus) {
      element?.focus();
    }
  });
</script>

{#if multiline}
  <textarea
    bind:this={element}
    {id}
    class={['input', 'textarea', `variant-${variant}`, { fill: isFill, busy: isBusy }]}
    rows={lines}
    {placeholder}
    {disabled}
    {...aria}
    {value}
    {oninput}
    {onfocus}
    {onblur}
    {@attach onKey}></textarea>
{:else}
  <input
    bind:this={element}
    {id}
    {type}
    class={['input', `variant-${variant}`, { busy: isBusy }]}
    {placeholder}
    {disabled}
    {...aria}
    {value}
    {autocomplete}
    autocorrect="off"
    {oninput}
    {onfocus}
    {onblur}
    {@attach onKey}
  />
{/if}

<style lang="scss">
  .input {
    &.variant-regular {
      --border: var(--tiny-border-color);
    }
    &.variant-borderless {
      --border: transparent;
    }
    width: 100%;
    border: 1px solid var(--border);
    padding: 5px 6px;
    border-radius: 3px;
    font-size: var(--tiny-font-size-medium);
    &::placeholder {
      color: var(--tiny-faded-color);
    }
    &.textarea {
      resize: vertical;
      &.fill {
        flex: 1 0 auto;
        resize: none;
      }
    }
    &.busy {
      pointer-events: none;
    }
  }
</style>
