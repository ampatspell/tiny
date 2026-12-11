# Notes for Claude

- Changesets: for now, mark every changeset `minor`, fixes included, never `patch`. See Releases in README.md.
- Before committing, run `npm run flc` (format, check, lint) at the root.
- Version commits from `npm run version` are titled `Version packages <version>`.
- The CLI's scaffolds (`cli/src/commands/scaffolds`) load `playground/scaffold.json` and the playground's files from
  GitHub `main`, not from the local checkout. A scaffold change only reaches the CLI once it's pushed.
- A published CLI only knows its own generators, and reads whatever `scaffold.json` is on `main`. Renaming or removing
  a generator breaks older CLIs, and a scaffold naming a new generator breaks them too. Release the CLI before pushing
  a `scaffold.json` that needs it.
- Svelte styles: don't reach into a child component with `:global(...)`. Pass a prop (such as `isResizing`) and let the
  child style itself.
- TypeScript: don't add return type annotations or helper types where inference already does the job. Keep them where
  a published package's `.d.ts` would otherwise fix an app-defined type (such as `Tiny.Role`) to the package's own. A
  type for what a function returns is `ReturnType<typeof fn>`, not an interface written out beside it.
- A value that needs a condition spanning lines (a multi-line ternary) is set with `run`:
  `const x = run(() => { if (…) { return …; } return …; })`. `run` is in `backend`'s `#lib/utils/utils.js` and
  `server`'s and `cli`'s `src/utils.ts`.
- A call that would run past 120 columns, such as a long template literal Prettier can't wrap, is split: name its parts
  with `const`s first, or with `run(() => { … })` when a part takes a condition.
- An object a function returns (such as a service from `createFiles()`) doesn't hold function bodies: define each one
  as a `const` above the `return`, and return them by shorthand (`return { byId, attach }`), their docs on those.
- Functions are arrows, `const fn = () => {}`, not `function fn() {}`; generators, which can't be arrows, excepted.
- Types are `type X = { … }`, not `interface X { … }`, unless merging needs an interface (`App.Locals`, `Tiny.Register`).
  kysely-codegen's generated `DB` types stay as it writes them.
- Svelte classes: toggle a class with `class:foo={isFoo}`, not a class array like `class={['a', isFoo && 'foo']}`.
