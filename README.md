# tiny

PocketBase-style backend embedded into a SvelteKit app via a Vite plugin.

```
./
  vite/        @tiny/vite   – Vite plugin: virtual modules, virtual admin routes
  cli/         @tiny/cli    – `tiny` command-line tool, runnable from the playground
  admin/       @tiny/admin  – admin UI; a runnable SvelteKit app *and* a packaged library
  playground/  playground      – host SvelteKit app with the admin embedded at /_admin
```

## Scripts

```sh
npm install
npm run dev         # build libs, then watch vite + cli + admin and run the playground (http://localhost:5173)
npm run dev:admin   # admin as a standalone app (http://localhost:5174)
npm run build       # build everything
npm run check       # build libs, then type-check every package (svelte-check / tsc)
npm run format      # prettier --write (format:check to only check)
npm run lint        # eslint (shared root eslint.config.js)
npm run flc         # format, check, lint — also available in each package
```

## How embedding works

- The admin is a regular SvelteKit app: `src/routes/+layout.svelte`, `+page.svelte` (dashboard),
  `about/+page.svelte` and the `[...rest]` catch-all. It links with plain `resolve()` from
  `$app/paths` using its own route ids (`resolve('/about')`), type-checked against its own routes.
  When embedded, the plugin redirects `$app/paths` imports _from the admin package_ to a wrapper
  whose `resolve` prefixes the mount point (`/about` → `/_admin/about`); everything else in
  `$app/paths` is re-exported unchanged, and the host's own code is unaffected. (`adminBase` from
  `virtual:tiny/client` is `''` standalone, `'/_admin'` embedded; `embedded` is `false` / `true`,
  also exported from `@tiny/admin/env`.)
- `tiny()` mirrors (by default; `tiny({ admin: false })` opts out of embedding altogether: no mirrored
  routes, layout wrapping or virtual hooks) the admin's `src/routes` tree into the host as
  **virtual** files under `src/routes/_admin/` — nothing is written to disk. Each virtual file wraps
  the real one (`<Component {...props} />`, or `export *` for `.ts`), so SvelteKit sees host-local
  module ids while the code stays in `@tiny/admin`. In dev, admin route files added/removed are
  picked up live. SvelteKit has no route-injection API and discovers routes with `fs`, so
  [virtual-routes.ts](vite/src/virtual-routes.ts) patches `fs` (only for registered paths)
  to make them visible to Kit's route scan; the plugin's `resolveId`/`load` serve them to Vite.
  This relies on SvelteKit internals: re-test when upgrading Kit.
- `@tiny/admin` ships uncompiled `.svelte` (via `svelte-package`). The plugin marks it
  `ssr.noExternal` and excludes it from `optimizeDeps`, so the host's Vite compiles it.
- The admin imports `virtual:tiny/client`, which the plugin generates from the host app's
  `src/tiny/` directory (`widgets/*.svelte` → dashboard widgets). Extensions are compiled in
  the host build, so they can import the host's `#lib`, stores and styles.
- Admin routes may use [remote functions](https://svelte.dev/docs/kit/remote-functions)
  (e.g. [about.remote.ts](admin/src/routes/about/about.remote.ts)). Kit registers them when
  the server transforms them, so they work embedded too.
- The admin uses `await` in components, and it is compiled with the host's Svelte options, so a
  host must enable both flags (the plugin fails the build with a clear message if `async` is off):
  `sveltekit({ experimental: { remoteFunctions: true }, compilerOptions: { experimental: { async: true } } })`.
  Boundaries around awaited remote data have no `pending` snippet, so SSR renders the data.
- In production with adapter-node, set `ORIGIN` or commands are rejected as cross-site.
- The plugin adds the admin package's real directory to `server.fs.allow`, so the browser can
  load its modules in dev when the package is linked from a workspace.
- The admin's server side lives in `@tiny/admin/server`: `createTiny()` returns `{ handle }` (for now a no-op),
  called from `src/hooks.server.ts`:
  - standalone: [admin/src/hooks.server.ts](admin/src/hooks.server.ts);
  - embedded: an app with no `src/hooks.server.{ts,js}` gets a **virtual** one from the plugin
    (`export const handle = createTiny().handle`, roughly). An app with its own hooks calls it
    itself, e.g. `export const handle = sequence(createTiny().handle, myHandle)`.
- Types for the virtual module: `/// <reference types="@tiny/vite/client" />` in `src/app.d.ts`.

## SvelteKit 3 notes

- No `svelte.config.js`: options go to `sveltekit({ adapter: adapter() })` in `vite.config.ts`.
- `$lib` is replaced by `#lib` (`"imports": { "#lib/*": "./src/lib/*" }` in package.json).
- `tsconfig.json` extends `$app/tsconfig`.
