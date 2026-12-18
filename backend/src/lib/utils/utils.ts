import type { UniversalFile } from '#lib/files.svelte.js';
import type { RemoteResource } from '$app/server';
import type { Component } from 'svelte';
// import type { UniversalFile } from '../files.svelte.ts';

export const images = ['image/png', 'image/jpeg'];

export const isAcceptingImages = (accept?: string[]) => {
  return !!accept && !accept.find((mime) => !mime.startsWith('image/'));
};

export const run = <T>(cb: () => T): T => {
  return cb();
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Any = any;

export type StringKey<T> = {
  [K in keyof T]: T[K] extends string ? K & string : never;
}[keyof T];

export type NumberKey<T> = {
  [K in keyof T]: T[K] extends number ? K & string : never;
}[keyof T];

export type BooleanKey<T> = {
  [K in keyof T]: T[K] extends boolean ? K & string : never;
}[keyof T];

export type FileKey<T> = {
  [K in keyof T]: T[K] extends UniversalFile | undefined ? K & string : never;
}[keyof T];

export type ArrayKey<T, V> = {
  [K in keyof T]: T[K] extends V[] ? K & string : never;
}[keyof T];

export type QueryResponse<T extends (...args: Any[]) => Any> =
  ReturnType<T> extends RemoteResource<infer R> ? R : undefined;

export type InferPropsFromComponent<C> = C extends Component<infer P> ? P : never;

export type OptionalId<T> = Omit<T, 'id'> & { id?: string | undefined };

export type Unpack<T> = {
  [K in keyof T]: Unpack<T[K]>;
};

export type Size = {
  width: number;
  height: number;
};

export type Point = {
  x: number;
  y: number;
};

/** `T` without `readonly` on its properties. */
export type Mutable<T> = { -readonly [K in keyof T]: T[K] };

/**
 * Lets a class write its own `readonly` properties, such as a `$state` field that is read-only outside of it:
 *
 *   readonly isSaving = $state<boolean>(false);
 *   asMutable<ResourceEditor<T>>(this).isSaving = true;
 *
 * Name the class: `this` stands for any subclass, which could narrow the property's type.
 */
export const asMutable = <T>(target: T): Mutable<T> => {
  return target as Mutable<T>;
};
