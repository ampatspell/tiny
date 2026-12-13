**Title:** "Cannot find module" sticks for imports from a symlinked workspace package until the language server restarts

### Describe the bug

In an npm/pnpm workspace, an app imports a sibling package through its `node_modules` symlink, and that package's
types are built into `dist`. If a `.svelte` file is checked while an import from that package can't resolve, the
"Cannot find module" error stays after the import becomes resolvable, until "Svelte: Restart Language Server". This
happens in two cases:

1. **A file the import needs is created later**, such as `dist/a.d.ts` when the package's build first empties `dist`
   (`svelte-package` does this) or hasn't run yet.
2. **The package's `package.json` `exports` gains the entry later**, such as when a new module is added to the package.

`svelte-check` from the command line reports no errors in either state.

### Reproduction

```
repro/
  package.json            { "private": true, "workspaces": ["lib", "app"] }
  node_modules/lib → ../lib   (made by npm install)
  lib/package.json        { "name": "lib", "type": "module",
                            "exports": { "./a": { "types": "./dist/a.d.ts", "default": "./dist/a.js" } } }
  lib/dist/               (empty)
  app/package.json        { "name": "app", "private": true, "type": "module" }
  app/tsconfig.json       { "compilerOptions": { "module": "esnext", "moduleResolution": "bundler", "strict": true,
                            "noEmit": true }, "include": ["src"] }
  app/src/App.svelte
```

```svelte
<script lang="ts">
  import { a } from 'lib/a';
</script>

{a}
```

Case 1:

1. Open `repro` in VS Code and open `app/src/App.svelte`: "Cannot find module 'lib/a'", as expected.
2. Create `lib/dist/a.d.ts` (`export declare const a: string;`) and `lib/dist/a.js`.
3. Edit `App.svelte`: the error stays. After "Svelte: Restart Language Server" it's gone.

Case 2: start with `lib/dist/b.d.ts` and `lib/dist/b.js` present, `import { b } from 'lib/b'` in `App.svelte`, and no
`./b` in `exports`. Add `"./b": { "types": "./dist/b.d.ts", "default": "./dist/b.js" }` to `exports`: the error stays
until a restart.

### What I found

I drove the language server over LSP the way VS Code does (dynamic `didChangeWatchedFiles` registration), opened
`App.svelte`, made the change, sent one `workspace/didChangeWatchedFiles` event, then an edit to `App.svelte`:

| Change                          | Event sent                                             | Error after |
| ------------------------------- | ------------------------------------------------------ | ----------- |
| create `lib/dist/a.d.ts`        | Created, `repro/lib/dist/a.d.ts` (what VS Code sends)  | stays       |
| create `lib/dist/a.d.ts`        | Created, `repro/node_modules/lib/dist/a.d.ts`          | **gone**    |
| add `./b` to `lib/package.json` | Changed, `repro/lib/package.json` (what VS Code sends) | stays       |
| add `./b` to `lib/package.json` | Changed, `repro/node_modules/lib/package.json`         | stays       |

**Case 1, symlink vs. real path.** TypeScript records the failed lookup under the symlinked path
(`…/node_modules/lib/dist/a.d.ts`). VS Code's watcher reports the real path (`…/lib/dist/a.d.ts`), and doesn't watch
inside `node_modules` by default anyway. `scheduleResolutionFailedLocationCheck` / `invalidateFailedLocationResolution`
in `module-loader.ts` compare the event's path with `failedLookupLocations` exactly, so the failed resolution is never
dropped. The same event under the symlinked path does fix it.

**Case 2, `package.json` changes.** `onPackageJsonChange` in `service.ts` clears the module specifier and auto-import
caches, but not the package.json info cache in the module resolution cache (`tsModuleCache`), so the old `exports` keep
being used whichever path the event names.

### Possible fix

- Case 1: match the event against failed lookups through realpath, for example by mapping each failed lookup location
  under `node_modules` to its realpath when it's cached, or by keeping a map of symlinked package directories → real
  directories, as tsserver's `symlinkCache` does.
- Case 2: when a `package.json` changes, clear the package.json info cache (or the resolutions that read that file) and
  mark the program dirty.

### Expected behaviour

Once the file or the export exists, the import resolves without a restart, as it does on a fresh start and in
`svelte-check`.

### System Info

- svelte-vscode 110.3.4, svelte-language-server 0.18.8 (the extension's own), TypeScript 6.0.3
- svelte 5.60.2, @sveltejs/kit 3.5.0, @sveltejs/package 3.0.3
- macOS, npm workspaces

### Which package is the issue about?

svelte-language-server

### Additional Information

`repro.mjs` (attached) runs all four rows of the table in a temporary workspace: `node repro.mjs [path to
svelte-language-server]`, by default the installed extension's. It exits with 1 while the bug is there.

Possibly related: #610 (node_modules needs a restart), #2930 (symlinked project folder), #3272 (workspace package
`exports`).
