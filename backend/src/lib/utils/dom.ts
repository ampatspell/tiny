/** Whether `el`, an element, contains `e`'s target; `false` for anything else, such as a virtual element (a rect). */
export const elementContainsEventTarget = (el: object | undefined, e: Event) => {
  if (el instanceof HTMLElement) {
    const target = e.target as Node;
    return el.contains(target);
  }
  return false;
};

export const getActiveHTMLElement = () => {
  const el = document.activeElement;
  if (el instanceof HTMLElement) {
    return el;
  }
};

export const isInputElement = (el: HTMLElement): el is HTMLInputElement | HTMLTextAreaElement => {
  if (el instanceof HTMLInputElement) {
    return true;
  }
  if (el instanceof HTMLTextAreaElement) {
    return true;
  }
  return false;
};

export const getActiveInputElement = () => {
  const el = getActiveHTMLElement();
  if (el && isInputElement(el)) {
    return el;
  }
};
