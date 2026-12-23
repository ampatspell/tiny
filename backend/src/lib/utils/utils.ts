import type { UniversalFile } from '#lib/files.svelte.js';
import type { Component } from 'svelte';
// import type { UniversalFile } from '../files.svelte.ts';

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
export type StringKey<T> = {
  [K in keyof T]: T[K] extends string ? K & string : never;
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
export type InferPropsFromComponent<C> = C extends Component<infer P> ? P : never;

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
