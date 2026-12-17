import { untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { on } from 'svelte/events';
import { getActiveHTMLElement } from './dom.ts';

/** The buttons in the element, in order. */
export const buttonsIn = (element: HTMLElement) => {
  return Array.from(element.querySelectorAll('button'));
};

/**
 * Moves the focus into the element with `focus`, which gets it, when it's shown, such as in a floater, and back to where
 * it was when it's removed, unless a click has moved it elsewhere.
 */
export const takeFocus = (focus: (element: HTMLElement) => void): Attachment<HTMLElement> => {
  return (element) => {
    const previous = getActiveHTMLElement();
    untrack(() => focus(element));
    return () => {
      const active = getActiveHTMLElement();
      if (!active || active === document.body || element.contains(active)) {
        previous?.focus({ preventScroll: true });
      }
    };
  };
};

/**
 * Handles the keys pressed in the element: `actionFor` returns what a key does, if anything. The browser and the page then
 * don't get that key, such as a files grid, which moves its selection with the arrow keys too.
 */
export const onKeys = (
  actionFor: (key: string, element: HTMLElement) => (() => void) | undefined,
): Attachment<HTMLElement> => {
  return (element) => {
    return on(element, 'keydown', (e) => {
      // With a modifier, it's the browser's, such as Alt and Left for back
      if (e.altKey || e.ctrlKey || e.metaKey) {
        return;
      }
      const action = actionFor(e.key, element);
      if (action) {
        e.preventDefault();
        e.stopPropagation();
        action();
      }
    });
  };
};

const buttonFor = (key: string, element: HTMLElement) => {
  const buttons = buttonsIn(element);
  const idx = buttons.findIndex((button) => button === document.activeElement);
  switch (key) {
    case 'ArrowUp':
      return buttons[Math.max(idx - 1, 0)];
    case 'ArrowDown':
      return buttons[Math.min(idx + 1, buttons.length - 1)];
    case 'Home':
      return buttons[0];
    case 'End':
      return buttons[buttons.length - 1];
  }
};

/**
 * Moves the focus between the element's buttons, such as a dropdown's options: with the up and down arrow keys, as far as
 * the ends, and to the first and the last with Home and End.
 */
export const moveFocus = onKeys((key, element) => {
  const button = buttonFor(key, element);
  if (button) {
    return () => button.focus();
  }
});
