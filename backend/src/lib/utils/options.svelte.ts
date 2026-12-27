import { recordToString } from './object';

let _guid = 0;
const _cache = new WeakMap<object, number>();

/** @internal */
export const guidFor = (object: object) => {
  let guid = _cache.get(object);
  if (!guid) {
    guid = ++_guid;
    _cache.set(object, guid);
  }
  return `${guid}`;
};

// Global, so that a getter from one copy of this module is recognized by another (src and dist both loaded)
const getterTag = Symbol.for('tiny:options-getter');

/** An option that is read each time it's used, as `getter()` makes it. */
export class OptionsGetter<T> {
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

/** @internal */
export const isGetter = (obj: unknown): obj is OptionsGetter<unknown> => {
  return typeof obj === 'object' && obj !== null && getterTag in obj;
};

/** Options as they're given: each a value, or a `getter()`. */
export type OptionsInput<T> = {
  [K in keyof T]: T[K] | OptionsGetter<T[K]>;
};

// Global, like getterTag
const optionsTag = Symbol.for('tiny:options');
const serializedTag = Symbol.for('tiny:options-serialized');

/** @internal */
export const isSerializable = (obj: unknown): obj is { [serializedTag]: Record<string, unknown> } => {
  return typeof obj === 'object' && obj !== null && serializedTag in obj;
};

/** @internal */
export const serialize = (obj: unknown) => {
  if (isSerializable(obj)) {
    return obj[serializedTag];
  }
};

/** @internal */
export const options = <T extends object>(
  args: OptionsInput<T>,
  meta?: { name: string; serialized?: (keyof T)[] },
): T => {
  if (optionsTag in args) {
    return args as T;
  }

  meta = meta ?? { name: 'Options', serialized: [] };
  const name = meta.name;

  const obj = Object.create(null) as T;

  for (const key in args) {
    const arg = args[key];
    if (isGetter(arg)) {
      Object.defineProperty(obj, key, { get: () => arg.value });
    } else {
      Object.defineProperty(obj, key, { value: arg, writable: false });
    }
  }

  const serialized = $derived.by(() => {
    const hash: Record<PropertyKey, unknown> = {};
    (meta.serialized ?? []).forEach((key) => {
      const value = obj[key];
      if (value !== undefined) {
        hash[key] = value;
      }
    });
    return hash;
  });

  const props = $derived(recordToString(serialized));

  const toPrimitive = () => {
    const id = guidFor(obj);
    const rest = Object.keys(props).length > 0 ? ` {${props}}` : '';
    return `<${name}:${id}${rest}>`;
  };

  Object.defineProperty(obj, optionsTag, { value: true, enumerable: false, writable: false });
  Object.defineProperty(obj, serializedTag, { get: () => serialized, enumerable: true });
  Object.defineProperty(obj, Symbol.toStringTag, { value: name, enumerable: true, writable: false });
  Object.defineProperty(obj, Symbol.toPrimitive, { value: toPrimitive, enumerable: false, writable: false });

  return obj;
};

/**
 * A class made with options, each a value or a `getter()`. Its fields read them from `this.opts`, `$derived` to follow
 * the getters:
 *
 *   class Greeting extends Model<{ name: string }> {
 *     readonly text = $derived(`Hello, ${this.opts.name}`);
 *   }
 *
 *   const greeting = new Greeting({ name: getter(() => user.name) });
 */
export class Model<O extends object = object> {
  /** The options, each read as the value it has now. */
  protected readonly opts: O;

  constructor(opts: OptionsInput<O>) {
    this.opts = options(opts);
  }
}
