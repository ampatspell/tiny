import { onKeys } from '#lib/utils/focus.js';
import { tick } from 'svelte';
import type { MonthModel } from './month.svelte.ts';

/** Focuses the button of the month's focusable day in the element. A day's button has its date as `data-date`. */
export const focusDate = (month: MonthModel, element: HTMLElement) => {
  const date = month.grid.find((date) => date.isFocusable);
  element.querySelector<HTMLElement>(`[data-date="${date?.formattedDate}"]`)?.focus({ preventScroll: true });
};

/** Moves the focus between the days in the element with the keys that `month.dateFor` knows. */
export const moveDate = (month: MonthModel) => {
  return onKeys((key, element) => {
    const date = month.dateFor(key);
    if (date) {
      return async () => {
        month.moveTo(date);
        await tick();
        focusDate(month, element);
      };
    }
  });
};
