import { prefersReducedMotion } from 'svelte/motion';

/** Whether an event, such as a click on the window, happened in `el`, or on it. */
export const elementContainsEventTarget = (el: HTMLElement | undefined, e: Event) => {
  // The window, which an event can be on too, isn't a `Node`
  if (el instanceof HTMLElement && e.target instanceof Node) {
    return el.contains(e.target);
  }
  return false;
};

/** The element that has the focus: `document.body` when none does, `undefined` if it isn't HTML's, such as an SVG's. */
export const getActiveHTMLElement = () => {
  const el = document.activeElement;
  if (el instanceof HTMLElement) {
    return el;
  }
};

/** Whether `el` is an input, of any type, or a textarea. */
export const isInputElement = (el: HTMLElement): el is HTMLInputElement | HTMLTextAreaElement => {
  if (el instanceof HTMLInputElement) {
    return true;
  }
  if (el instanceof HTMLTextAreaElement) {
    return true;
  }
  return false;
};

/** The input or textarea that has the focus, if one does. */
export const getActiveInputElement = () => {
  const el = getActiveHTMLElement();
  if (el && isInputElement(el)) {
    return el;
  }
};

/** Whether Escape was pressed for the page to close or clear something: in a focused input, it's the input's. */
export const isEscape = (e: KeyboardEvent) => {
  return e.key === 'Escape' && !getActiveInputElement();
};

/** Whether `key` was pressed with only Command, or Control, the first time while it's held, and nothing took it yet. */
export const isShortcut = (e: KeyboardEvent, key: string) => {
  return e.key === key && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && !e.repeat && !e.defaultPrevented;
};

/** Scrolls the page to its top: smoothly, unless `isInstant`, by default whether reduced motion is preferred. */
export const scrollToTop = (isInstant = prefersReducedMotion.current) => {
  window.scrollTo({ top: 0, behavior: isInstant ? 'instant' : 'smooth' });
};
