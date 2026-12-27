import type { Any } from './utils';

/** Which way to sort: up, or down. */
export type SortDirection = 'asc' | 'desc';

/** What to sort objects by. */
export type SortDescriptor<T> = {
  /** What of an object is compared. */
  value: (object: T) => Any;
  /** Up (`asc`), such as A to Z and the oldest date first, or down (`desc`). */
  direction: SortDirection;
};

/** One thing to sort by, or several: each decides between those the ones before it don't. */
export type SortDescriptors<T> = SortDescriptor<T> | SortDescriptor<T>[];

const toDescriptors = <T>(arg: SortDescriptors<T>) => {
  if (Array.isArray(arg)) {
    return arg;
  }
  return [arg];
};

/** A copy of `arr`, sorted; `arr` itself if there is nothing to sort it by. */
export const sortedBy = <T>(arr: T[], _descriptors: SortDescriptors<T> | undefined): T[] => {
  if (!_descriptors) {
    return arr;
  }

  const descriptors = toDescriptors(_descriptors);

  const sort = (descriptor: SortDescriptor<T>, a: T, b: T) => {
    const av = descriptor.value(a);
    const bv = descriptor.value(b);
    if (av === bv) {
      return 0;
    }
    if (descriptor.direction === 'desc') {
      return av < bv ? 1 : -1;
    } else {
      return av < bv ? -1 : 1;
    }
  };

  return [...arr].sort((a, b) => {
    for (const descriptor of descriptors) {
      const order = sort(descriptor, a, b);
      if (order !== 0) {
        return order;
      }
    }
    return 0;
  });
};

/** Whether `value` is set, for `filter`, whose result's type then has no `undefined`, `null` or `false`. */
export const isTruthy = <T>(value?: T | undefined | null | false): value is T => {
  return !!value;
};

/** The last one in `array`, `undefined` if it's empty. */
export const lastObject = <T>(array: readonly T[]): T | undefined => {
  return array[array.length - 1];
};

/**
 * The one after `object`: after the last one it's `undefined`, or with `wrap` the first. `undefined` too if `object`
 * isn't in `array`.
 */
export const nextObject = <T>(array: readonly T[], object: T, wrap: boolean = false) => {
  const idx = array.indexOf(object);
  if (idx === -1) {
    return;
  } else if (wrap && idx === array.length - 1) {
    return array[0];
  }
  return array[idx + 1];
};

/**
 * The one before `object`: before the first one it's `undefined`, or with `wrap` the last. `undefined` too if `object`
 * isn't in `array`.
 */
export const prevObject = <T>(array: readonly T[], object: T, wrap: boolean = false) => {
  const idx = array.indexOf(object);
  if (idx === -1) {
    return;
  }
  if (idx === 0) {
    if (wrap) {
      return lastObject(array);
    }
    return;
  }
  return array[idx - 1];
};

/** Removes the one at `index` from `array` itself, unless it's -1, as `indexOf` gives for one that isn't there. */
export const removeObjectAt = <T>(array: T[], index: number) => {
  if (index > -1) {
    array.splice(index, 1);
  }
};

/** Adds `object` at the end of `array` itself, unless it's in it already. */
export const addObject = <T>(array: T[], object: T) => {
  if (array.includes(object)) {
    return;
  }
  array.push(object);
};

/** Removes `object` from `array` itself, if it's in it. */
export const removeObject = <T>(array: T[], object: T) => {
  const index = array.indexOf(object);
  removeObjectAt(array, index);
};
