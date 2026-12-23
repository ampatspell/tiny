# A website for tiny

A plan, as of 2026-12-23: a landing page, guides, the docs and generated API docs. Once it's built, delete this file:
what was decided goes in `decisions.md`, what's left in `open.md`.

## Decided

- It's an app in this repo, a private workspace, `website`, and it uses tiny.
- The docs stay files in this repo, and the API docs are generated from the sources.
- It looks as tiny does.
- Nothing is edited in the admin, for now: tiny gives it the design, its components and markdown.
- The backend is on from the start all the same, with sign-up closed and no backups to S3.
- Guides are in `backend/docs/guides`, so that they ship with the package, match the release, and coding agents can read
  them.
- Only the latest release's docs, while tiny is at 0.x.

## With the backend on

- Sign-up is closed with `defineRoles([], { signUp: false })`. The first user signs up either way and becomes an admin,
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
| `/`       | A page in `website`                                                                                    |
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

- `backend` has 256 modules, and `/api` covers 47 of them, and 5 of the other packages': what the docs, templates and
  playground import. It's the list to start from for making the public API smaller, which is to be done later.
- Of the 317 exports of all of them, about 175 have a doc. Those that don't are mostly in `utils`, `button`,
  `files.svelte` and `database`'s types, and the 15 components and their props, but for a `//` comment here and there,
  which isn't in the `.d.ts`.
- Types made with `ReturnType` of a function that isn't exported, such as `LocalFile`, say nothing of what's in them.
- Links from a type's name to its page, in the declarations, would help.

## Design

- `@ampatspell/tiny/tokens.scss` sets tiny's tokens (`--tiny-…`) on `:root`. The site can't be wrapped in `tiny.svelte`
  instead: it covers the window and turns zoom off.
- The site has a layout of its own, and uses few of tiny's components, only ones that are in the API list.
- `compact` is `false` on the server, so a page would show the wide layout on a phone until it hydrates. The site's
  layout uses CSS `@media` instead.

## Steps

1. Done: the tokens in a file of their own.
2. Done: `website`, with its layout and `/docs`. To do: deploy it, once a release has `tokens.scss`.
3. Done: the landing page and getting started. Guides are among the docs, at `/docs/getting-started`, not `/guides`: one
   navigation, and one route.
4. Done: `/api`, for the first list of modules. To do: docs for what has none.
5. Guides for tasks (emails, resources, uploads), then search.

## To decide

- Its domain.
