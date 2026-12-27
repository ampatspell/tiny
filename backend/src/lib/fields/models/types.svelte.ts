import type { FieldDefinition } from './field-definition.svelte.ts';
import type { Field } from './field.svelte.ts';

export type Data = Record<string, unknown>;

/** The field that a definition, `T`, makes; what isn't one, such as a field left out as `undefined`, stays as it is. */
type InferField<T> = T extends FieldDefinition ? ReturnType<T['field']> : T;

/** What a field serializes to, its `all` or `dirty`; what isn't a field stays as it is. */
type InferSerialized<T, K extends keyof Field['serialized']> = T extends Field ? T['serialized'][K] : T;

/** The fields that `R`, a record of definitions as `define` is given, makes. */
export type InferFields<R extends Data> = { [K in keyof R]: InferField<R[K]> };

/** All the values of the fields `R` makes, serialized. */
export type InferSerializedAll<R extends Data> = { [K in keyof R]: InferSerialized<InferField<R[K]>, 'all'> };

/** The values of the fields `R` makes, serialized, each only if it changed. */
export type InferSerializedDirty<R extends Data> = {
  [K in keyof R]?: InferSerialized<InferField<R[K]>, 'dirty'>;
};

/**
 * An array field's change to the item `id`: added, with all its values, `T`; updated, with those of `D` that changed;
 * or deleted.
 */
export type ArrayChange<T extends object = object, D extends object = T> = { id: string } & (
  ({ state: 'added' } & T) | ({ state: 'updated' } & Partial<D>) | { state: 'deleted' }
);

/** An array field's change, `R` being its items' definitions. */
export type SerializedDirtyArrayItem<R extends Data> = ArrayChange<InferSerializedAll<R>, InferSerializedDirty<R>>;
