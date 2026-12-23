/** @internal */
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

/** @internal */
export const recordToStyle = (obj: Record<string, unknown>) => {
  return Object.keys(obj)
    .reduce<string[]>((arr, key) => {
      return [...arr, `${key}: ${obj[key]}`];
    }, [])
    .join('; ');
};
