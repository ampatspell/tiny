export const hashCodeTag = '_tiny-hash-code' as const;

const hasHashCodeTag = (obj: unknown) => {
  return typeof obj === 'object' && obj !== null && hashCodeTag in obj;
};

const isPlainObject = (arg: unknown): arg is Record<string, unknown> => {
  if (typeof arg !== 'object' || arg === null) {
    return false;
  }
  const prototype = Object.getPrototypeOf(arg);
  return prototype === Object.prototype || prototype === null;
};

/** Whether two values are the same: arrays and plain objects by what's in them, files by id, and the rest as `===`. */
export const equals = (a: unknown, b: unknown): boolean => {
  if (hasHashCodeTag(a) && hasHashCodeTag(b)) {
    return a[hashCodeTag] === b[hashCodeTag];
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((value, index) => equals(value, b[index]));
  }
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((key) => key in b && equals(a[key], b[key]));
  }
  return a === b;
};
