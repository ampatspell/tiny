import { dev } from '$app/env';
import { guidFor, recordToString } from './object';
import { options, type OptionsInput } from './options.js';

// Global, so that a model from one copy of this module is recognized by another (src and dist both loaded)
const serializedTag = Symbol.for('tiny:model-serialized');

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

/** What a model says it is, as a string: `<Item:12 {name=messages}>`. */
export type ModelMeta<K extends PropertyKey = string> = {
  /** What it's called. @default its class's name in dev, and `Model` in a build, which shortens it */
  name?: string;
  /** Which of its fields it shows, but for those that are `undefined`. @default none */
  serialized?: K[];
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
    const serialized: Record<PropertyKey, unknown> = {};
    for (const key of this.meta?.serialized ?? []) {
      const value = (this as Record<PropertyKey, unknown>)[key];
      if (value !== undefined) {
        serialized[key] = value;
      }
    }
    return serialized;
  }

  /** @internal */
  get [Symbol.toStringTag]() {
    // A build shortens a class's own name
    return this.meta?.name ?? (dev ? this.constructor.name : 'Model');
  }

  /** @internal */
  [Symbol.toPrimitive]() {
    const props = recordToString(this[serializedTag]);
    const rest = props ? ` {${props}}` : '';
    return `<${this[Symbol.toStringTag]}:${guidFor(this)}${rest}>`;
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
  protected readonly opts: Readonly<O>;

  constructor(opts: OptionsInput<O>) {
    super();
    this.opts = options(opts);
  }
}
