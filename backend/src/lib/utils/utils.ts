import type { UniversalFile } from '#lib/files.svelte.js';

/** The images browsers are asked for: a file field's `accept`, for one that takes only images. */
export const images = ['image/png', 'image/jpeg'];

/** @internal */
export const isAcceptingImages = (accept?: string[]) => {
  return !!accept && !accept.find((mime) => !mime.startsWith('image/'));
};

/** Calls `cb` and returns what it does: for a `const` whose value takes an `if`. */
export const run = <T>(cb: () => T): T => {
  return cb();
};

/** @internal */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Any = any;

/** @internal */
export type StringKey<T, V extends string = string> = {
  [K in keyof T]: T[K] extends V ? K & string : never;
}[keyof T];

/** @internal */
export type NumberKey<T> = {
  [K in keyof T]: T[K] extends number ? K & string : never;
}[keyof T];

/** @internal */
export type BooleanKey<T> = {
  [K in keyof T]: T[K] extends boolean ? K & string : never;
}[keyof T];

/** @internal */
export type FileKey<T> = {
  [K in keyof T]: T[K] extends UniversalFile | undefined ? K & string : never;
}[keyof T];

/** @internal */
export type ArrayKey<T, V> = {
  [K in keyof T]: T[K] extends V[] ? K & string : never;
}[keyof T];

/** @internal */
export type OptionalId<T> = Omit<T, 'id'> & { id?: string | undefined };

/** A width and a height, in pixels. */
export type Size = {
  width: number;
  height: number;
};

/**
 * `T` without `readonly` on its properties.
 *
 * @internal
 */
export type Mutable<T> = { -readonly [K in keyof T]: T[K] };

/**
 * Lets a class write its own `readonly` properties, such as a `$state` field that is read-only outside of it:
 *
 *   readonly isSaving = $state<boolean>(false);
 *   asMutable<ResourceEditor<T>>(this).isSaving = true;
 *
 * Name the class: `this` stands for any subclass, which could narrow the property's type.
 *
 * @internal
 */
export const asMutable = <T>(target: T): Mutable<T> => {
  return target as Mutable<T>;
};

/** How narrow and wide something can be, in pixels. */
export type Constraints = {
  min: number;
  max: number;
};

/**
 * `width` as it fits: within its `constraints`, and leaving `rest` of what's `available` to what's beside it, unless
 * that's narrower than its `min`.
 */
export const fitWidth = (
  width: number,
  {
    constraints: { min, max } = { min: -Infinity, max: Infinity },
    available = Infinity,
    rest = 0,
  }: {
    /** How narrow and wide it can be. Without them, as narrow and wide as it is. */
    constraints?: Constraints | undefined;
    /** The width there is, for it and what's beside it. Without it, such as until it's measured, there's no limit. */
    available?: number | undefined;
    /** The least that's left to what's beside it. @default 0 */
    rest?: number;
  },
) => {
  return Math.max(min, Math.min(width, max, available - rest));
};
