import { dev } from '$app/env';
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

/** What an object says it is, as a string: `<Item:12 {name=messages}>`. */
export type ModelMeta<K extends PropertyKey = string> = {
  /** What it's called. @default its class's name in dev, and `Model` in a build, which shortens it */
  name?: string;
  /** Which of its fields it shows. @default none */
  serialized?: K[];
};

// The fields `meta` names, but for those that are `undefined`
const toSerialized = (obj: object, meta: ModelMeta<PropertyKey> | undefined) => {
  const hash: Record<PropertyKey, unknown> = {};
  for (const key of meta?.serialized ?? []) {
    const value = (obj as Record<PropertyKey, unknown>)[key];
    if (value !== undefined) {
      hash[key] = value;
    }
  }
  return hash;
};

const toLabel = (obj: object, name: string, serialized: Record<PropertyKey, unknown>) => {
  const props = recordToString(serialized);
  const rest = props ? ` {${props}}` : '';
  return `<${name}:${guidFor(obj)}${rest}>`;
};

/** @internal */
export const options = <T extends object>(args: OptionsInput<T>, meta?: ModelMeta<keyof T>): T => {
  if (optionsTag in args) {
    return args as T;
  }

  const name = meta?.name ?? 'Options';

  const obj = Object.create(null) as T;

  for (const key in args) {
    const arg = args[key];
    if (isGetter(arg)) {
      Object.defineProperty(obj, key, { get: () => arg.value });
    } else {
      Object.defineProperty(obj, key, { value: arg, writable: false });
    }
  }

  const serialized = $derived(toSerialized(obj, meta));
  const toPrimitive = () => toLabel(obj, name, serialized);

  Object.defineProperty(obj, optionsTag, { value: true, enumerable: false, writable: false });
  Object.defineProperty(obj, serializedTag, { get: () => serialized, enumerable: true });
  Object.defineProperty(obj, Symbol.toStringTag, { value: name, enumerable: true, writable: false });
  Object.defineProperty(obj, Symbol.toPrimitive, { value: toPrimitive, enumerable: false, writable: false });

  return obj;
};

/**
 * A class that says what it is as a string, such as in a log, as its `meta` has it:
 *
 *   class Counter extends Model {
 *     protected readonly meta = this.defineMeta({ serialized: ['count'] });
 *     count = $state(0);
 *   }
 *
 *   console.log(`${new Counter()}`); // <Counter:1 {count=0}>
 */
export class Model {
  /** Its name, and which of its fields it shows, as `defineMeta` gives it. */
  declare protected readonly meta?: ModelMeta;

  /** A `meta` whose `serialized` is checked to be the model's public fields. */
  protected defineMeta(meta: ModelMeta<keyof this>) {
    return meta as ModelMeta;
  }

  /** @internal */
  get [serializedTag]() {
    return toSerialized(this, this.meta);
  }

  /** @internal */
  get [Symbol.toStringTag]() {
    // A build shortens a class's own name
    return this.meta?.name ?? (dev ? this.constructor.name : 'Model');
  }

  /** @internal */
  [Symbol.toPrimitive]() {
    return toLabel(this, this[Symbol.toStringTag], this[serializedTag]);
  }
}

/**
 * A `Model` made with options, each a value or a `getter()`. Its fields read them from `this.opts`, `$derived` to
 * follow the getters:
 *
 *   class Greeting extends OptionsModel<{ name: string }> {
 *     readonly text = $derived(`Hello, ${this.opts.name}`);
 *   }
 *
 *   const greeting = new Greeting({ name: getter(() => user.name) });
 */
export class OptionsModel<O extends object = object> extends Model {
  /** The options, each read as the value it has now. */
  protected readonly opts: O;

  constructor(opts: OptionsInput<O>) {
    super();
    this.opts = options(opts);
  }
}
