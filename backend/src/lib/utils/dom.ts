import { prefersReducedMotion } from 'svelte/motion';

/** @internal */
export const elementContainsEventTarget = (el: HTMLElement | undefined, e: Event) => {
  if (el instanceof HTMLElement) {
    const target = e.target as Node;
    return el.contains(target);
  }
  return false;
};

/** @internal */
export const getActiveHTMLElement = () => {
  const el = document.activeElement;
  if (el instanceof HTMLElement) {
    return el;
  }
};

/** @internal */
export const isInputElement = (el: HTMLElement): el is HTMLInputElement | HTMLTextAreaElement => {
  if (el instanceof HTMLInputElement) {
    return true;
  }
  if (el instanceof HTMLTextAreaElement) {
    return true;
  }
  return false;
};

/** @internal */
export const getActiveInputElement = () => {
  const el = getActiveHTMLElement();
  if (el && isInputElement(el)) {
    return el;
  }
};

/**
 * Whether Escape was pressed for the page to close or clear something: in a focused input, it's the input's.
 *
 * @internal
 */
export const isEscape = (e: KeyboardEvent) => {
  return e.key === 'Escape' && !getActiveInputElement();
};

/** Scrolls the page to its top: smoothly, unless `isInstant`, by default whether reduced motion is preferred. */
export const scrollToTop = (isInstant = prefersReducedMotion.current) => {
  window.scrollTo({ top: 0, behavior: isInstant ? 'instant' : 'smooth' });
};
