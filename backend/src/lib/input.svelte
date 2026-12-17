<script module lang="ts">
  export type InputType = 'text' | 'textarea' | 'password';
  export type InputVariant = 'regular' | 'borderless';
  export type InputAutocomplete = 'off' | 'email' | 'current-password' | 'new-password';
</script>

<script lang="ts">
  let uid = $props.id();

  let {
    id = uid,
    label,
    isDisabled,
    isBusy,
    type = 'text',
    variant = 'regular',
    rows = 6,
    value,
    placeholder,
    autofocus,
    autocomplete = 'off',
    onEnter,
    onInput,
    onBlur,
  }: {
    // For a `<label for>` elsewhere to name it, such as a field's
    id?: string;
    // Its name for screen readers, where no `<label>` gives it one
    label?: string;
    isDisabled?: boolean;
    isBusy?: boolean;
    type?: InputType;
    variant?: InputVariant;
    rows?: number;
    value: string | undefined;
    placeholder?: string;
    autofocus?: boolean;
    autocomplete?: InputAutocomplete;
    onEnter?: (value: string) => void;
    onInput?: (value: string) => void;
    onBlur?: (value: string) => void;
  } = $props();

  let multiline = $derived(type === 'textarea');

  let initial: string | undefined;

  let targetAsInput = (e: Event) => {
    return e.target as HTMLInputElement;
  };

  let onkeyup = (e: KeyboardEvent) => {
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
  };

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
    class={['input', 'textarea', `variant-${variant}`]}
    class:busy={isBusy}
    {rows}
    {placeholder}
    {disabled}
    aria-label={label}
    {value}
    {oninput}
    {onkeyup}
    {onfocus}
    {onblur}></textarea>
{:else}
  <input
    bind:this={element}
    {id}
    {type}
    class={['input', `variant-${variant}`]}
    class:busy={isBusy}
    {placeholder}
    {disabled}
    aria-label={label}
    {value}
    {autocomplete}
    autocorrect="off"
    {oninput}
    {onkeyup}
    {onfocus}
    {onblur}
  />
{/if}

<style lang="scss">
  .input {
    &.variant-regular {
      --border: var(--tiny-border-color-1);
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
      color: var(--tiny-faded-color-1);
    }
    &.textarea {
      resize: vertical;
    }
    &.busy {
      pointer-events: none;
    }
  }
</style>
