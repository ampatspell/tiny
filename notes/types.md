# Types to clean up

From reading the code on 2026-12-26. None of the ideas are type-checked. Remove each once it's done. The order to go in:
the quick fixes, then `Fields<D, R>` in a commit of its own, then the rest of the fields and the resources.

Paths are in `backend/src/lib`, unless they start with a package's folder.

## Quick fixes

- `utils/mark.ts`: nothing uses it. Delete the file.
- `fields/models/types.svelte.ts`: nothing uses `InferFieldsRecordFromFactory` or `InferArrayFieldItem`.
- `server/array.ts`: `ArrayChange` is nearly the same type as `SerializedDirtyArrayItemRecord` in
  `fields/models/types.svelte.ts`, which also takes an added item's values apart from an updated one's. One could go.
- `server/index.ts`: `App.Locals`, `Tiny` and `JobServices` each list the same five services by hand.
- `utils/utils.ts`: `InferPropsFromComponent` does the job of Svelte's `ComponentProps`, which `markdown/define.ts` uses.
  There's a commented-out import at the top too.
- `server/src`'s `users`, `files` and `auth` each cast `database.db as unknown as Kysely<DB>`. The cast is needed, as
  Kysely's types are invariant, but could be in one helper.

## Types to write by hand, for the API docs

As `Files` is, in `files.svelte.ts` (see `decisions.md`): what these pages of `/api` show is an inferred type, or says nothing.
From all 55 pages, on 2026-12-27. The worst first:

- `server/src`'s `FilesService`, `UsersService`, `AuthService`, `EventsService` and `DatabaseService`: each is the
  `ReturnType` of its `create…()`. `tiny/server`'s page, where an app finds `getFiles()` and the others, only shows
  `type FilesService = ServerFilesService<Tiny.Thumbnail>`, so none of their methods are anywhere in the API docs. Their
  docs are on what each `create…()` returns, and would move to the types. Writing them isn't enough: the server package
  has no page, so it needs one, or `tiny/server`'s has to show what the alias is of. `User` and `Session` are written by
  hand already, and are hidden the same way. `TinyServer` is a `ReturnType` too, but no page shows it.
- `markdown/parse.ts`: `Markdown` and `MarkdownResult` are the `ReturnType` of `loadMarkdown` and `parse`, and
  `loadMarkdown` shows the whole shape, without `parse`'s doc.
- `resources/editor.svelte.ts`: `ResourceEditor`'s `backend` lists each of tiny's routes. It only needs its type named:
  `$derived.by<ResolvedPathname>`. `backend/navigation/model.svelte.ts`, `preview/model.svelte.ts` and
  `resources/context.svelte.ts` have the same, but no page.
- `server/emails.ts`: `RenderedEmail` is the `ReturnType` of `renderEmail`, three strings without a doc.
- `roles.ts`, `thumbnails.ts` and `events/define.ts`: `RolesDefinition`, `ThumbnailsDefinition` and `EventsDefinition`
  are the `ReturnType` of their `define…()`, which shows the shape, with docs. Written by hand, the shape would be under
  the type's own name. `Tiny.Register` infers the app's names from them: check that it still does.
- `emails.ts` and `markdown/define.ts`: `EmailDefinition` and `MarkdownComponentDefinition` are the `ReturnType` of
  functions that return what they're given, so they're `Email` and `MarkdownComponent` with their defaults. Use those.
- `utils/action.svelte.ts`: `useAction` takes `ConstructorParameters<typeof Action<T>>`:
  `OptionsInput<ActionOptions<T>>` says what that is.

Revisit the `ReturnType` rule in `CLAUDE.md` first: "A type for what a function returns is `ReturnType<typeof fn>`, not
an interface written out beside it". Each of these goes against it, as `Files` does, and 0.27.0 moved the
services, `RolesDefinition` and `ThumbnailsDefinition` to `ReturnType`. It could stay for what's private, with
types a public module exports written by hand, their docs on their fields. The rule before it, on return type
annotations, would then need the same exception: a function returning such a type names it.

Hard to read too, but not for this: `utils/schema.ts`'s schemas and `server/array.ts`'s `arrayChanges` are valibot's
types, written out. Remote functions infer their arguments from them, so they'd have to keep that.
`sentrySourceMaps`' `ReturnType` is of another package's function.

## Functions to turn into classes

As `files.svelte.ts`'s were (see `decisions.md`). These keep state in a function, return it through `options()` with a
`getter()` for each field, and export the `ReturnType`. A class has each field once, and is the type. `CLAUDE.md` asks
for it too: reactive state lives in classes. None has a page in the API docs, so it's for the code alone:

- `file-drop.svelte.ts`: `createFileDropModel`, `FileDropModel`. The simplest one to start with.
- `grid/selection.svelte.ts`: `createGridSelection`, `GridSelection`.
- `backend/navigation/model.svelte.ts`: `createItem`, `Item`.
- `backend/context.svelte.ts`: `createBackend`, `Backend`. It calls `useGuard()`, so it has to be made while a component
  is, as now.
- `grid/sortable.svelte.ts`: `createGridSortable`, `GridSortable`. The largest: it adds listeners and an `$effect` as
  it's made, which go in the constructor, as `ResourceEditor`'s does. Try dragging one cell and a selection after.

These could be, for less:

- `calendar/month/month.svelte.ts`: `MonthModel` is a class, but its `years` and `months` are each an `options()` object
  made in a `$derived`, with more `$derived`s inside. A class for each would be flatter.
- `auth/guard/forms/model.svelte.ts`: `useForm`, `UseForm`. It has fields and a `perform`, no state of its own.
- `events/broadcast.svelte.ts` and `utils/listeners.ts`: private state, but none of it reactive.

Not these: the server's services and what's under them (`createAttempts`, `createLog`, `createRequestLog`, …), objects
of functions over private values, as `CLAUDE.md` has services; and `markdown/parse.ts`, which has no state.

## Fields

- `fields/models/fields.svelte.ts`: `Fields` and `Serialized` take a whole `Factory` as a type parameter, constrained by
  a type inferred from itself: `F extends Factory<D, InferFieldsDefinitionRecordFromFactory<F>>`. `Fields<D, R>`, `R`
  being the definitions, looks to be enough, and `InferFieldsDefinitionRecordFromFactory` would go. `ResourceEditor`'s
  `fields` and `define` name the type, and change with it. The risk is assignability: `withErrors` is a method because,
  as a property, fields with other keys wouldn't be assignable to `Fields`.
- `fields/models/types.svelte.ts`: ten `Infer…` types, chained. See what's left of them after `Fields<D, R>`.
- `fields/fields/value.svelte.ts`: `ValueField` and `ValueFieldDefinition` are generic over each other, held together
  with `Any`, and each kind of value field repeats it.

## Resources

`resources/define.ts`:

- The constraints and defaults of `I`, `D`, `E` and `L` are repeated across the list types.
- `L` is the loader in `ResourceEditOptions`, and the list class everywhere else.

## Fine as they are

- The `as unknown as` casts in `list` and `single`, in `resources/define.ts`: on purpose, as the comment above them says.
- `vite/src/routes.ts` has the most `any`, but it wraps `node:fs`'s overloaded functions.
- `server/src/index.ts` has many types only because it exports the package's.
