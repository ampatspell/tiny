/** @internal */
export const omit = <T extends object, K extends keyof T & string>(obj: T, keys: K[]): Omit<T, K> => {
  const result = { ...obj };
  for (const key of keys) {
    delete result[key];
  }
  return result;
};

/** @internal */
export const recordToString = (serialized: Record<PropertyKey, unknown>) => {
  return Object.keys(serialized)
    .map((key) => {
      let value = serialized[key];
      if (Array.isArray(value)) {
        value = `[${value.map((item) => String(item)).join(', ')}]`;
      }
      return `${key}=${value}`;
    })
    .join(', ');
};

/** Whether an object has any keys, such as whether a save has changed fields: an update with none fails. */
export const hasKeys = (arg: object) => {
  return Object.keys(arg).length > 0;
};
