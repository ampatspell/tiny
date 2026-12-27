// Global, so that a getter from one copy of this module is recognized by another (src and dist both loaded)
const getterTag = Symbol.for('tiny:options-getter');

/** An option that is read each time it's used, as `getter()` makes it. */
class OptionsGetter<T> {
  readonly [getterTag] = true;
  private _value: () => T;

  constructor(fn: () => T) {
    this._value = fn;
  }

  get value() {
    return this._value();
  }
}

/** An option that follows what `fn` reads, such as `$state`, instead of the value it had at first. */
export const getter = <T>(fn: () => T) => {
  return new OptionsGetter<T>(fn);
};

const isGetter = (obj: unknown): obj is OptionsGetter<unknown> => {
  return typeof obj === 'object' && obj !== null && getterTag in obj;
};

/** Options as they're given: each a value, or a `getter()`. */
export type OptionsInput<T> = {
  [K in keyof T]: T[K] | OptionsGetter<T[K]>;
};

// Global, like getterTag
const optionsTag = Symbol.for('tiny:options');

/**
 * Options to read from, made from those a function was given: each is the value it has now, whether it was given as a
 * value or a `getter()`. For a function that takes options; a class has them as an `OptionsModel`'s `opts`:
 *
 *   export const useTitle = (_opts: OptionsInput<{ title: string }>) => {
 *     const opts = options(_opts);
 *     $effect(() => {
 *       document.title = opts.title;
 *     });
 *   };
 *
 *   useTitle({ title: getter(() => post.title) });
 *
 * Read them from it each time, as above: `const { title } = opts` and `{ ...opts }` have only the values it had then.
 * What `options()` already made is returned as it is.
 */
export const options = <T extends object>(args: OptionsInput<T>): Readonly<T> => {
  if (optionsTag in args) {
    return args as T;
  }

  const obj = Object.create(null) as T;

  for (const key in args) {
    const arg = args[key];
    if (isGetter(arg)) {
      Object.defineProperty(obj, key, { get: () => arg.value, enumerable: true });
    } else {
      Object.defineProperty(obj, key, { value: arg, enumerable: true });
    }
  }

  Object.defineProperty(obj, optionsTag, { value: true });

  return obj;
};
