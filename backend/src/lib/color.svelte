<script lang="ts">
  import type { AriaAttributes } from 'svelte/elements';
  import { elementContainsEventTarget } from './utils/dom.ts';
  import { labelOf } from './utils/aria.ts';
  import { withValue } from './utils/string.ts';

  let {
    aria,
    value,
    onInput: _onInput,
  }: {
    // For screen readers, such as a field's error; its name, such as a field's label, is read with the value
    aria?: AriaAttributes;
    value: string;
    onInput: (value: string) => void;
  } = $props();

  let name = $derived(withValue(labelOf(aria), value));

  let input = $state<HTMLInputElement>();
  let button = $state<HTMLButtonElement>();
  let isOpen = false;

  // Clicked while the picker is open, it only closes, which the browser does when the button is pressed
  let onclick = () => {
    isOpen = !isOpen;
    if (isOpen) {
      input?.click();
    }
  };

  let onClose = () => {
    isOpen = false;
  };

  let onPointerDown = (e: PointerEvent) => {
    if (!elementContainsEventTarget(button, e)) {
      onClose();
    }
  };

  let onInput = () => {
    if (input) {
      _onInput(input.value);
    }
  };
</script>

<!-- The browser doesn't say when the picker closes: it does on a press elsewhere, and on keys such as Escape, the keyup of
  which the page gets only once it's closed -->
<svelte:window onpointerdowncapture={onPointerDown} onkeyup={onClose} onblur={onClose} />

<div class="color">
  <button type="button" class="content" style:--color={value} {...aria} aria-label={name} {onclick} bind:this={button}
  ></button>
  <input bind:this={input} class="input" type="color" tabindex="-1" aria-hidden="true" {value} oninput={onInput} />
</div>

<style lang="scss">
  .color {
    width: 100%;
    height: 26px;
    border-radius: 3px;
    position: relative;
    box-shadow: inset 0 0 0 1px var(--tiny-border-color);
    background: var(--tiny-input-background-color);
    padding: 2px;
    > .content {
      width: 100%;
      height: 100%;
      border-radius: 2px;
      background: var(--color);
      /* Over the border around it */
      &:focus-visible {
        outline-offset: 1px;
      }
    }
    > .input {
      position: absolute;
      top: 2px;
      left: 2px;
      padding: 0;
      opacity: 0;
      border: none;
      pointer-events: none;
    }
  }
</style>
