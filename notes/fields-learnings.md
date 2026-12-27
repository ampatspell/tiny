# What went wrong with the fields' types

The Fields section of [types.md](types.md), explained for someone new to TypeScript: what each problem is, why it's one,
and what to write instead. The fixes were tried in a copy of the repo on 2026-12-27, and pass the type check of the
backend, the playground and the website. They aren't in the code yet.

What apps see is right: `string('name')` refuses a key that isn't a string, and `serialized.all` has the exact type of
each field. The problems are in how tiny's own code gets there. All of them are about types only, so none is a bug when
the app runs.

## 1. Take the type that varies, not the object it's in

`Fields` needs to know two things: the data it edits, `D`, and the record that `define`'s function returned, `R`.
`Factory<D, R>` has both, and `Fields` takes the whole factory as its type parameter:

```ts
class Fields<
  D extends Data = Data,
  F extends Factory<D, InferFieldsDefinitionRecordFromFactory<F>> = Factory<D>,
> { … }
```

`R` is now hidden inside `F`, so another type has to dig it out again:

```ts
type InferFieldsDefinitionRecordFromFactory<F> = F extends Factory<Data, infer R> ? R : never;
```

`infer R` means "match the type against this pattern, and call what's in this place `R`". Look at the constraint on `F`
with that in mind: `F` has to be a factory of whatever `F` is a factory of. It refers to itself, and says nothing about
`R`.

Taking `R` directly needs neither:

```ts
type FieldsOptions<D extends Data, R extends Data> = {
  data: D;
  factory: Factory<D, R>;
};

class Fields<D extends Data = Data, R extends Data = Data> { … }
```

TypeScript still works out `R` by itself from the factory it's given. In `ResourceEditor`, `Fields<V, Factory<V, R>>`
becomes `Fields<V, R>`.

**The sign to look for:** a type parameter that's only ever used to `infer` something out of it. Make that something the
parameter.

## 2. Name the steps that mean something, not every step

`fields/models/types.svelte.ts` has ten `Infer…` types that call each other. They answer only two questions: which
field does a definition make, and what does that field serialize to? The rest are combinations: one field or a whole
record, `all` or `dirty`, starting from a factory, from definitions or from fields.

With `R` at hand, four are enough:

```ts
/** The field a definition makes. What isn't a definition stays as it is. */
type FieldFor<T> = T extends FieldDefinition ? ReturnType<T['field']> : T;

type FieldsFor<R extends Data> = {
  [K in keyof R]: FieldFor<R[K]>;
};

/** What a definition's field serializes to. */
type SerializedFieldFor<T, S extends 'all' | 'dirty'> = T extends FieldDefinition
  ? ReturnType<T['field']>['serialized'][S]
  : T;

type SerializedFor<R extends Data, S extends 'all' | 'dirty'> = {
  [K in keyof R]: SerializedFieldFor<R[K], S>;
};
```

`all` and `dirty` differ by one word, so that word is a parameter, `S`, just as it would be in a function.

### The trap in it: conditional types and unions

It looks as if `SerializedFieldFor` could be written straight into `SerializedFor`. That was the first attempt, and it's
wrong:

```ts
type SerializedFor<R extends Data, S extends 'all' | 'dirty'> = {
  [K in keyof R]: FieldFor<R[K]> extends Field ? FieldFor<R[K]>['serialized'][S] : R[K];
};
```

The backend compiled, but the playground's galleries didn't. Their `files` field is left out for a new gallery, so its
type is a union, `ArrayFieldDefinition | undefined`.

- `T extends … ? … : …`, where `T` is a type parameter on its own, is worked out for each member of a union
  separately: the definition gives its serialized type, `undefined` stays `undefined`. This is called distribution.
- With anything else before `extends`, such as `FieldFor<R[K]>`, the union is checked as a whole.
  `ArrayField | undefined` isn't a `Field`, so it takes the `: R[K]` branch, and the result is the definition itself.

So a small type with a parameter of its own is sometimes needed, not just tidier. It's also why a change to these types
is checked with `npm run check` at the root, not only in `backend`.

## 3. A default isn't a constraint

In `fields/fields/value.svelte.ts`:

```ts
abstract class ValueFieldDefinition<
  T = unknown,
  F = ValueField<T, Any, Any>,
  O extends ValueFieldDefinitionOptions<T, F> = ValueFieldDefinitionOptions<T, F>,
>
```

`F` looks as if it has to be a `ValueField`, but `=` only says what it is when it's left out. `extends` is what limits
it. As written, this compiles:

```ts
type Wrong = ValueFieldDefinition<boolean, number>; // a definition of a field that is a number
```

| Written           | Means                                            |
| ----------------- | ------------------------------------------------ |
| `F = X`           | `X` if it's left out, and anything at all if not |
| `F extends X`     | Has to be given, and has to be an `X`            |
| `F extends X = Y` | Has to be an `X`, and is `Y` if it's left out    |

## 4. Two classes that are generic over each other

A field needs its definition's type, to read options such as a dropdown's `items`. A definition needs its field's type,
so that `didUpdate({ field })` knows what `field` is. Both take the other as a type parameter, which can't be written
out in full: `ValueField<T, S, ValueFieldDefinition<T, ValueField<T, S, …>>>` never ends. `Any` is what cuts it off, and
each kind of field has to repeat its own name to fill it in:

```ts
class BooleanFieldDefinition extends ValueFieldDefinition<T, BooleanField, BooleanFieldDefinitionOptions> { … }
```

`BooleanField` is there twice, as `BooleanFieldDefinitionOptions` is `ValueFieldDefinitionOptions<T, BooleanField>`
already. And only the options need it: that's where an app's `didUpdate` gets its type. The class just passes the call
on. So `F` stays on the options, now with a constraint, and leaves the class:

```ts
type ValueFieldDefinitionOptions<T, F extends ValueField<T, Any, Any> = Any> = …;

abstract class ValueFieldDefinition<
  T = unknown,
  O extends ValueFieldDefinitionOptions<T> = ValueFieldDefinitionOptions<T>,
> extends FieldDefinition<O> {
  didUpdate(pair: FieldUpdatePair<T, Any>) {
    this.opts.didUpdate?.(pair);
  }
}

class BooleanFieldDefinition extends ValueFieldDefinition<T, BooleanFieldDefinitionOptions> { … }
```

`Any` isn't gone: `any` turns checking off wherever it reaches, and `willUpdate` and `didUpdate` inside tiny still take
one. What matters is that it doesn't reach apps, whose `field` is still a `BooleanField`, and that a wrong `F` in the
options, such as `number`, is now an error.

**The sign to look for:** a type parameter that a class only passes along. Leave it on the type that uses it.

## 5. Nothing tells you about an unused or repeated type

- `InferFieldsRecordFromFactory` and `InferArrayFieldItem` aren't used anywhere. The type check and ESLint don't say
  so, as something exported could be used by another file. Search for a type's name before keeping it, and export only
  what another file imports.
- `SerializedDirtyArrayItemRecord` and `ArrayChange`, in `server/array.ts`, describe the same three changes: `added`,
  `updated` and `deleted`. TypeScript compares types by their shape, not their name, so the two work together and
  nothing shows that there are two. If one changes, the other has to be changed by hand. The only difference is that the
  first can take an added item's values apart from an updated one's.

## What's fine as it is

- `as` in `Fields.record` and `Serialized`: they build an object key by key in a loop, which TypeScript can't follow, so
  it has to be told the result's type. Each `as` is right where the object is made, so nothing after it needs one.
- Generics as such. `Factory<D, R>` is what makes `string('count')` an error for a number. It has two parameters, and
  each is something that really varies.
