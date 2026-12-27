import { on } from 'svelte/events';
import { elementContainsEventTarget } from '../utils/dom.ts';
import { useFloaters } from './floaters/model.svelte.ts';

/**
 * Calls `onClickOutside` for a click outside the elements, before what's clicked gets it. While a floater is open, clicks
 * are its own: one in a confirmation opened from the elements isn't outside them. What stops a click on the window, as a
 * floater and a resize handle do, keeps it from this. It runs an effect.
 */
export const useClickOutside = (elements: () => (HTMLElement | undefined)[], onClickOutside: () => void) => {
  const floaters = useFloaters();

  const onClick = (e: MouseEvent) => {
    if (floaters.isEmpty && !elements().some((element) => elementContainsEventTarget(element, e))) {
      onClickOutside();
    }
  };

  $effect(() => {
    return on(document, 'click', onClick, { capture: true });
  });
};
