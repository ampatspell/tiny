/** `value` as CSS, in pixels: `5px`; `undefined` without one, or if it's `NaN`. */
export const px = (value: number | undefined) => {
  if (typeof value === 'number' && !isNaN(value)) {
    return `${value}px`;
  }
};

/** `value` as CSS, `url("…")`, such as for a background image; `undefined` without one. */
export const url = (value: string | undefined) => {
  if (value) {
    return `url("${value}")`;
  }
};

/**
 * An object as the text of a `style` attribute, its keys as CSS has them: `{ left: '5px', 'z-index': 1 }` is
 * `left: 5px; z-index: 1`. Leaves out what's `undefined`.
 */
export const recordToStyle = (obj: Record<string, unknown>) => {
  return Object.keys(obj)
    .filter((key) => obj[key] !== undefined)
    .map((key) => `${key}: ${obj[key]}`)
    .join('; ');
};
