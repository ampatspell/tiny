import type { AriaAttributes } from 'svelte/elements';

/** The name that a component's `aria` prop gives it, such as a field's label, if it does. */
export const labelOf = (aria: AriaAttributes | undefined) => {
  return aria?.['aria-label'] ?? undefined;
};
