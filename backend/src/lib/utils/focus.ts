import { untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { on } from 'svelte/events';
import { lastObject, nextObject, prevObject } from './array.ts';
import { getActiveHTMLElement } from './dom.ts';
import { run } from './utils.ts';

/** The buttons in the element, in order. */
export const buttonsIn = (element: HTMLElement) => {
  return Array.from(element.querySelectorAll('button'));
};

/** What Tab goes to in the element, in order. */
export const tabbableIn = (element: HTMLElement) => {
  const elements = element.querySelectorAll<HTMLElement>(
    'a[href], button, input, select, textarea, summary, [tabindex]',
  );
  return Array.from(elements).filter((element) => {
    return (
      element.tabIndex >= 0 && !element.matches(':disabled') && element.checkVisibility({ visibilityProperty: true })
    );
  });
};

/**
 * Moves the focus to what's next in the element, or before it with Shift, when Tab is pressed: from either end to the
 * other, and into the element from outside it. All of it, not only at the ends: Safari's own Tab skips buttons, and
 * would leave from the last input.
 */
export const keepTabIn = (element: HTMLElement, e: KeyboardEvent) => {
  if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) {
    return;
  }
  e.preventDefault();
  const elements = tabbableIn(element);
  const active = elements.find((element) => element === document.activeElement);
  const next = run(() => {
    if (!active) {
      return e.shiftKey ? lastObject(elements) : elements[0];
    }
    return e.shiftKey ? prevObject(elements, active, true) : nextObject(elements, active, true);
  });
  next?.focus();
  // As the browser's Tab does
  if (next instanceof HTMLInputElement) {
    next.select();
  }
};

/** Moves the focus into the element with `focus`, which gets it, when it's shown, such as in a floater. */
export const takeFocus = (focus: (element: HTMLElement) => void): Attachment<HTMLElement> => {
  return (element) => {
    untrack(() => focus(element));
  };
};

/**
 * Moves the focus back to where it is now when the element is removed, such as a floater, unless a click has moved it
 * elsewhere. Called as the element's component is made, before anything in it takes the focus.
 */
export const returnFocus = (): Attachment<HTMLElement> => {
  const previous = getActiveHTMLElement();
  return (element) => {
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

/**
 * Calls `onReleased` for a key released in the element that was also pressed in it. One can be released in it that
 * wasn't: the Enter that opened a popup, which then gave it the focus, or the Escape that closed one.
 */
export const onKeyReleased = (onReleased: (e: KeyboardEvent) => void): Attachment<HTMLElement> => {
  return (element) => {
    let pressed: string | undefined;
    const cancel = [
      on(element, 'focus', () => {
        pressed = undefined;
      }),
      on(element, 'keydown', (e) => {
        pressed = e.key;
      }),
      on(element, 'keyup', (e) => {
        if (e.key === pressed) {
          pressed = undefined;
          onReleased(e);
        }
      }),
    ];
    return () => {
      cancel.forEach((fn) => fn());
    };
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
