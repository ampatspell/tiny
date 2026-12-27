# A website for tiny

The plan for a landing page, guides, the docs and generated API docs, and how far it is, as of 2026-12-23. Once it's
built, delete this file: what was decided goes in `decisions.md`, what's left in `open.md`.

## Where it stands

All of it is on `main`, merged from the branch `website` on 2026-12-27, and not deployed. The landing page, the docs with
one guide, and the API docs work, on Node 26, the only version tried. `website/README.md` says how each part works, and
what the build fails on.

It also came with changes to the packages, with changesets, none of it released:

- `tokens.scss`, which the website needs. 0.51.0 doesn't have it.
- `tiny generate list` and `daily` name an item after the list, `Post` of `posts`, with `--item` for another name. The
  getting started guide has those names, so it's right only from the next release on.
- `@ampatspell/tiny` exports only what `backend/scripts/public.ts` lists, which breaks apps that import the rest.

## Next

1. Release, when the user says to. See Releases in the root README.
2. Deploy the website, which installs tiny from npm, so only after that release. Sign up at once: the first user becomes
   an admin. Its domain isn't decided. Its Docker image was built and run on 2026-12-27, with the packages packed from
   this repo. The container has to reach the site at its `ORIGIN`: SvelteKit fetches what the build prepared from there
   (`_app/remote/…`), even to render a page on the server, and where it can't, every page but the overviews is a 500.
   The healthcheck doesn't notice. Once deployed, check with `curl -I "$ORIGIN"` in the container's terminal.
3. Guides for tasks: emails, resources and uploads. `backend/docs/guides/getting-started.md` is the one to go by: made
   by building the app it describes, and its code run as written. What they'd teach is in `emails.md`, `resources.md`,
   `fields.md` and `files.md` as reference. A new guide is also listed in `website/src/lib/docs/docs.ts`.
4. Search, over the docs and the API. Nothing about it is decided.
5. Smaller: what's left under [API docs](#api-docs).

## Checking a change

- `npm run flc` at the root, then `npm run build` in `website`, and `node build` there with `PORT` and `ORIGIN` set. The
  build is what checks the docs' links and that each public module has a page.
- The website and the playground link to the packages here, which hides what an installed one lacks. For a change to
  `exports` or the generators, `npm pack` server, vite, cli, images and backend, install those in an app outside this
  repo, and run `npx tiny check` and its admin.
- The landing page's code samples and screenshots, and the guide, are of the same app: change them together.

## Decided

- It's an app in this repo, a private workspace, `website`, and it uses tiny.
- The docs stay files in this repo, and the API docs are generated from the sources.
- It looks as tiny does.
- Nothing is edited in the admin, for now: tiny gives it the design, its components and markdown.
- The backend is on from the start all the same, with sign-up closed and no backups to S3.
- Guides are in `backend/docs/guides`, so that they ship with the package, match the release, and coding agents can read
  them. On the site they're among the docs, `/docs/getting-started`, not at `/guides`: one navigation, and one route.
- Only the latest release's docs, while tiny is at 0.x.

## With the backend on

- Sign-up is closed with `defineRoles(() => ({ signUp: false }))`. The first user signs up either way and becomes an admin,
  so do that as soon as it's deployed.
- Backups to S3 are off as long as the bucket's variables (`S3_ENDPOINT`, …) aren't set. The copies made before
  migrations stay on, locally.
- Pages can't be prerendered: the root layout, `hello.svelte`, asks who is signed in with a `query`, which SvelteKit
  refuses while prerendering. They're rendered for each request.
- What they render is prepared by the build: a `prerender` remote function, with each doc's name in its `inputs`, gives
  the parsed tree. A name that isn't in them is a 500, so the page has to check it first, for a 404.
- It's deployed as the playground is, with `.tiny` in a volume.

Tried on 2026-12-23 in a throwaway app, with adapter-node: the docs render on the server in a few milliseconds each,
code highlighted, and neither the parser nor the highlighter reaches the browser.

## The pages

| Path      | From                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------ |
| `/`       | `website/src/lib/landing/index.md`                                                                     |
| `/docs/…` | `backend/docs`, its `guides` included, and the READMEs of cli, server, vite, images, sentry and resend |
| `/api/…`  | The built `.d.ts` files, which have the sources' `/** … */` docs                                       |

Docs and declarations are read from the `@ampatspell/tiny` it installs: the working copy in this repo, the release from
npm once deployed, as the playground is. So the site never describes what isn't released.

## Docs

What `parse` gives is a tree, which the site changes before rendering it, with no change to tiny:

- An `id` for each heading, as GitHub makes them, which the docs' own anchors count on, and a table of contents.
- Links between docs (`fields.md#arrays`) and to the READMEs on GitHub become the site's; others stay GitHub's.
- A link to a doc or a heading that isn't there should fail the build: nothing else would notice, as pages aren't
  prerendered.

## API docs

A script of the site's, with TypeScript's API, not TypeDoc: for each module, its exports with their declaration, as
highlighted code, and their doc. Both were tried on 15 modules. TypeDoc leaves out components' props, as
`svelte-package` doesn't export their type, and its types are a tree that would need a renderer of its own.

- `/api` covers every module `@ampatspell/tiny` exports, `backend/scripts/public.ts`'s list, but for icons and styles,
  and 5 of the other packages'. See "What's public is a list" in `decisions.md`.
- All that's public has a doc, but for the types of the server's tables, which are generated.
- Links from a type's name to its page, in the declarations, would help.
- Where a type is inferred, TypeScript writes SvelteKit's `ResolvedPathname` out as each of tiny's routes.
  `declarations.ts` puts the name back with a regular expression, but misses `ResourceEditor`'s `backend`, whose routes
  are in another order. Once that one names its type (see [types.md](types.md)), no page needs it: it can go.
- TypeScript and Prettier are imported by a name Vite doesn't see. Imported as usual, the server has a copy of both, 35 MB
  more.

## Design

- `@ampatspell/tiny/tokens.scss` sets tiny's tokens (`--tiny-…`) on `:root`. The site can't be wrapped in `tiny.svelte`
  instead: it covers the window and turns zoom off.
- The site has a layout of its own, and uses few of tiny's components, only ones that are in the API list.
- `compact` is `false` on the server, so a page would show the wide layout on a phone until it hydrates. The site's
  layout uses CSS `@media` instead.
