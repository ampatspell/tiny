# Types to clean up

From reading the code on 2026-12-26. None of the ideas are type-checked. Remove each once it's done.

Paths are in `backend/src/lib`, unless they start with a package's folder.

## Functions to turn into classes

As `files.svelte.ts`'s were (see `decisions.md`). These keep state in a function, return it through `options()` with a
`getter()` for each field, and export the `ReturnType`. A class has each field once, and is the type. `CLAUDE.md` asks
for it too: reactive state lives in classes. None has a page in the API docs, so it's for the code alone:

- `file-drop.svelte.ts`: `createFileDropModel`, `FileDropModel`. The simplest one to start with.
- `grid/selection.svelte.ts`: `createGridSelection`, `GridSelection`.
- `backend/navigation/model.svelte.ts`: `createItem`, `Item`.
- `backend/context.svelte.ts`: `createBackend`, `Backend`.
- `grid/sortable.svelte.ts`: `useGridSortable`, `GridSortable`. The largest: it adds listeners and an `$effect` as
  it's made, which go in the constructor, as `ResourceEditor`'s does. Try dragging one cell and a selection after.

These could be, for less:

- `calendar/month/month.svelte.ts`: `MonthModel` is a class, but its `years` and `months` are each an `options()` object
  made in a `$derived`, with more `$derived`s inside. A class for each would be flatter.
- `auth/guard/forms/model.svelte.ts`: `createCredentialsForm`, `CredentialsForm`. It has fields and a
  `perform`, no state of its own.
- `events/broadcast.svelte.ts` and `utils/listeners.ts`: private state, but none of it reactive.

Not these: the server's services and what's under them (`createAttempts`, `createLog`, `createRequestLog`, …), objects
of functions over private values, as `CLAUDE.md` has services; and `markdown/parse.ts`, which has no state.

## Resources

`resources/define.ts`:

- The constraints and defaults of `I`, `D`, `E` and `L` are repeated across the options' types.

## Fine as they are

- The `as unknown as` casts in `list` and `single`, in `resources/define.ts`: on purpose, as the comment above them says.
- `utils/schema.ts`'s schemas and `server/array.ts`'s `arrayChanges` are hard to read in the API docs, as valibot's types
  written out. Remote functions infer their arguments from them, so they have to keep that.
- `sentrySourceMaps`' `ReturnType` is of another package's function.
- `vite/src/routes.ts` has the most `any`, but it wraps `node:fs`'s overloaded functions.
- `server/src/index.ts` has many types only because it exports the package's.
