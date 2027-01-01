# Notes for Claude

- Changesets: for now, mark every changeset `minor`, fixes included, never `patch`. See Releases in README.md.
- No backward compatibility: nobody uses tiny yet. Change or remove what's there, without aliases, deprecations, support
  for old forms, or migration steps in changesets and docs.
- Before committing, run `npm run flc` (format, check, lint) at the root.
- `npm run version` commits by itself, as `Version packages <version>`: commit everything else first.
- `tiny generate`'s templates are in `cli/templates` and ship with the CLI: a change reaches apps with the CLI's next
  release. They aren't the playground's files: change a template there, not in the playground.
- Svelte styles: don't reach into a child component with `:global(...)`. Pass a prop (such as `isResizing`) and let the
  child style itself. Except in a markdown variant's `theme`, whose elements tiny renders: there, always under a class of
  the theme's own.
- Before writing a helper, or a lookup or calculation inline, look for one that does it: in the file it would go in, then
  `backend/src/lib/utils`, and `src/utils.ts` in `server` and `cli`. Use it, or extend it, instead of adding another.
- TypeScript: don't add return type annotations or helper types where inference already does the job. Keep them where
  a published package's `.d.ts` would otherwise fix an app-defined type (such as `Tiny.Role`) to the package's own. In
  private code, a type for what a function returns is `ReturnType<typeof fn>`, not a type written out beside it.
- A type that a public module exports is written out, never a `ReturnType`, unless it's `@internal`: the website's API
  docs show it as it's written. The docs of its fields and methods are on it, and a function that returns it says so.
- Type parameters: take the type that varies, not the object it's in. One that's only used to `infer` something out of
  it should be that something (`Fields<D, R>`, not `Fields<D, Factory<D, R>>`). One that's only passed along, or that
  nothing gives, goes.
- `F = X` only says what `F` is when it's left out: limit it with `F extends X = X`. `ResourceListItemProps` can't, as
  the comment on it says.
- `T extends … ? … : …` takes a union's members one by one only when `T` is a type parameter on its own. With anything
  else before `extends`, such as `InferField<R[K]>`, the union is checked as a whole, and an optional field's
  `… | undefined` takes the wrong branch. Check a change to such types with `npm run check` at the root: the backend
  alone can pass while the playground doesn't.
- Export from a private module only what another file imports: neither the type check nor ESLint reports an export that
  nothing uses. Except a class that another file's declarations name, as `Factory`'s do `StringFieldDefinition`: without
  the export, `npm run check` fails.
- No ternary operator (`a ? b : c`) in new code, nor `&&` to pick a value: `if` with early returns. A value that needs a
  condition is set with `run`:
  `const x = run(() => { if (…) { return …; } return …; })`. `run` is in `backend`'s `#lib/utils/utils.js` and
  `server`'s and `cli`'s `src/utils.ts`. A `$derived` that needs one is `$derived.by(() => { … })`, not
  `$derived(run(…))`.
- A call that would run past 120 columns, such as a long template literal Prettier can't wrap, is split: name its parts
  with `const`s first, or with `run(() => { … })` when a part takes a condition.
- An object a function returns (such as a service from `createFiles()`) doesn't hold function bodies: define each one
  as a `const` above the `return`, and return them by shorthand (`return { byId, attach }`), their docs on those, or on
  the type if it's written out.
- Functions are arrows, `const fn = () => {}`, not `function fn() {}`; generators, which can't be arrows, excepted.
- A job's `steps.run()` saves what its `run` returns, as JSON. When the result isn't used, drop it with braces:
  `run: async () => { await c.setup(); }`, not `run: c.setup` or `run: () => c.setup()`. An unexpected return would
  otherwise be kept in the database, or, if it can't be JSON, fail a step whose work is done, which then runs again.
- Types are `type X = { … }`, not `interface X { … }`, unless merging needs an interface (`App.Locals`, `Tiny.Register`).
  kysely-codegen's generated `DB` types stay as it writes them.
- Svelte classes: toggle a class with an object in the `class` attribute, `class={['item', { selected: isSelected }]}`,
  not with `class:selected={isSelected}`, which Svelte deprecates.
- Svelte is runes only (`$props`, `$state`, `$derived`), never `export let`. Data goes through SvelteKit remote
  functions (`*.remote.ts`, with `experimental.async`), not `+page.server.ts` or `+layout.server.ts` loads.
- A `$derived(await query())` is `undefined` until the query's first result, even when the query always yields a value:
  `hello.svelte` renders the guard inside `{#if current}` for that. What renders inside such a gate needs no `undefined`
  checks of its own.
- A query's refresh in a remote function isn't waited for: `void getPosts().refresh()`, not `await` or a bare call.
  ESLint checks it only in `cli/templates`, `playground` and `website`.
- Braces around every `if`, `else` and loop body, even a single statement (ESLint `curly: all`).
- Reactive state lives in classes with `$state` fields, in `*.svelte.ts` files (`busy.svelte.ts`,
  `auth/guard/model.svelte.ts`). A context is made with Svelte's `createContext`, not `setContext`/`getContext` with a
  key: `const [get, set] = createContext<Busy>()`.
- A function's prefix says where it can be called. `use…` reads a context or needs an `$effect`: as a component is made,
  or in an effect if that's all it needs, never after an `await`. `set…` sets a context, as a component is made.
  `create…` makes something new, and `get…` gives the app's only one: both anywhere.
- A class is made with its `create…` function, below it in the same file, not with `new` where it's needed. One that
  needs an `$effect` has a `use…` or a `set…` instead (`useGridSortable`, `setGuard`). Errors are thrown with `new`.
- Component styles are `<style lang="scss">`, and only what's specific to the component: a reset of an element, such as a
  button's border or padding, goes in `backend/src/lib/tiny.scss`. Validation uses valibot, not zod.
- Breakpoints live in `backend/src/lib/media-queries.ts` as Svelte `MediaQuery`s. A component follows one with
  `class={['sidebar', { compact: compact.current }]}`, never an `@media` query of its own (CSS `@media` can't read a
  variable). Except in `website`, whose pages render on the server, where `compact` is always `false`: its layout uses
  `@media`.
- File and folder names are kebab-case, components included (`sign-in.svelte`).
- Exported functions, types and their fields carry a `/** … */` doc saying what they are or do, in a plain sentence.
- There are no tests: a change is checked with `npm run flc` and, when it shows in the UI, by running it.

## Repo mechanics

- `backend/package.json`'s `exports` is generated by `backend/scripts/exports.ts` (run by `build` and `watch`) from the
  list in `backend/scripts/public.ts`; don't edit it by hand. A file in `src/lib` is private unless it's listed: a new
  public one also goes in `website/src/lib/api/modules.ts`, or the website's build fails. Renaming, moving or unlisting
  one breaks apps that import it. An export of a public module that's only for tiny itself is marked `@internal`.
- `svelte-package` doesn't compile the SCSS in `backend/src/lib`'s and `images/src`'s components, only drops `lang="scss"`: their `<style>`s
  have to be CSS too, nesting included. No `//` comments (`/* … */` instead), `@use`, mixins or `$variables`.
- In `backend`, routes import the lib with `#lib/…`, and `src/lib` uses both `#lib/…` and relative paths. Installed
  from npm, the Vite plugin (`resolveId` in `vite/src/index.ts`) gives `#lib/…` the same `?v=…` query relative
  imports carry: without it a module, and its contexts, would load twice.
- Packages use each other through their built `dist/`. After changing `server`, `vite`, `cli` or `images`, run
  `npm run build:libs` (or keep `npm run dev` running) before `backend` or `playground` sees it. `npm run check` builds
  them first. A running `npm run dev` rebuilds `server` but keeps the code it started with: restart it to see a change
  there.
- `website` and `playground` don't import from `$app/types`: SvelteKit's types take the last `$app/types` loaded, and an
  import loads the app's before the backend's, so `resolve()` then knows only the backend's routes. For
  `ResolvedPathname`, use `ReturnType<typeof resolve>`.
- To see a change running: `npm run dev` serves the playground at http://localhost:5173 and its admin at `/_admin`;
  `npm run dev:backend` runs the backend alone at :5174, `npm run dev:website` the website at :5175. The first user to
  sign up becomes an admin.
- `npm install` deletes the `$app` that SvelteKit generates in each package's `node_modules`: run `npm run build:libs`
  after it, or an app's build fails with "Tsconfig not found $app/tsconfig".
- Database types are generated, never edited by hand: the server's (`server/src/database/schema.ts`) with
  `npm run types -w @ampatspell/tiny-server`, an app's (`src/tiny/database.ts`) with `tiny types`, which migrates
  first. In the playground: `npm run tiny -w playground -- generate migration <description>`, then `-- migrate` or `-- types`.
- The playground is free to experiment in, its data included, without asking. When done, undo the experiment's own code
  changes by hand, never with a blanket `git checkout` or `git clean`: the working tree may hold uncommitted work. Then
  delete its data with `npm run tiny -w playground -- purge --yes`, and restart `npm run dev` if it's running.

## Writing

- Arrows are `→` and `←`, not drawn ones like `──►` or `◄──`, in diagrams too.
- Commit subjects start with a Conventional Commits prefix when one fits: `feat:` (new behavior), `fix:` (a bug),
  `refactor:` (same behavior, different code), `docs:` (READMEs, CLAUDE.md, comments), `style:` (formatting only),
  `test:`, `perf:`, `build:` (packaging, dependencies, scripts), `chore:` (changesets, `notes/open.md`, upkeep). After
  the prefix, the subject is imperative and sentence case: `fix: Load scaffolds from main's latest commit`. Version
  commits stay `Version packages <version>`. A body, wrapped at 120 columns and in bullets when there are several
  points, only when the change needs explaining.
- Each package's README documents its behavior: when a change alters it, update that README in the same commit. It ships
  to npm, where relative links break: link to the rest of the repo, the package's own files included, with
  `https://github.com/ampatspell/tiny/blob/main/…` (`tree` for a folder).
- `@ampatspell/tiny`'s reference is its README and `backend/docs`, a file for each topic, listed in the README's table.
  A change to a topic goes in its file. The docs ship with the package and npm doesn't render them, so they link to
  each other relatively (`fields.md#arrays`, `../README.md#types`); the rest of the repo is still linked to on GitHub.
- A new file in `backend/docs` is also listed in `website/src/lib/docs/docs.ts`, or the website's build fails, as it does
  for a link between docs that goes nowhere.
- `backend/agents.md` is the guide for coding agents that apps import from the installed package. Update it when a change
  alters how an app is built with tiny, and keep it short: it's read into each session.
- When work finishes an item in `notes/open.md`, remove it.
- What a later session should know goes in `notes/`, not in Claude's own memory: `notes/open.md` has what's unfinished,
  `notes/decisions.md` what was decided and why. Read them before releasing or proposing a change of direction. The repo
  is public: no secrets or personal details.
