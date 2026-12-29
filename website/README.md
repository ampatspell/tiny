# website

tiny's website, an app built with tiny: a landing page, the docs, the API docs and the changelog.

`npm run dev:website` at the repository root builds the libraries, then runs it at http://localhost:5175.

## The landing page

Its content is in [index.md](src/lib/landing/index.md), with the page's title and description as front matter, parsed
and its code highlighted by the build. What markdown has no layout for is a component, such as `<Section>` and
`<Split>`: they're in [src/lib/landing](src/lib/landing), and [src/tiny/markdown.ts](src/tiny/markdown.ts) lists them,
with the attributes each takes, in the `landing` variant, which the docs don't have, with its styles,
[theme.svelte](src/lib/landing/theme.svelte). A wrong one, such as a `doc` that isn't there, doesn't fail the build: the page shows the
error in its place.

Its code samples and screenshots are of the app the [getting started guide](../backend/docs/guides/getting-started.md)
makes: change them together.

## Docs

`/docs` has a page for each file of [backend/docs](../backend/docs), its guides included, and each package's README, listed in
[src/lib/docs/docs.ts](src/lib/docs/docs.ts), with its title and what it covers. A new file in `backend/docs` has to be
added there.

They're read from the packages installed: this repository's working copy, or the release from npm once it's deployed, so
the site only describes what's released. To show a change while developing, load the page again.

[src/lib/server/docs.ts](src/lib/server/docs.ts) parses each with tiny's markdown, gives its headings the ids GitHub does,
and points its links to other docs to their pages. That's done by the build, for `getDoc()`, a `prerender` remote
function. The pages themselves are rendered for each request, as tiny's root layout asks who is signed in.

The build fails if a file in `backend/docs` isn't listed, or a link goes to a doc or a heading that isn't there.

## API docs

`/api` has a page for each module listed in [src/lib/api/modules.ts](src/lib/api/modules.ts): all that
`@ampatspell/tiny` exports, but for icons and styles, the other packages an app imports, and `@ampatspell/tiny-server`,
whose services `tiny/server` gives an app. Its title is what follows `@ampatspell/tiny/`,
and its description is in the list. The rest is read from the package installed, as the docs are:
[src/lib/server/declarations.ts](src/lib/server/declarations.ts) finds what the module's `.d.ts` exports, with
TypeScript's API, and formats each declaration with Prettier, its members' comments in it. A component's is its props'
type. An export's own `/** … */` goes below it, so that is where to change what a page says.

[src/lib/server/api.ts](src/lib/server/api.ts) writes that as markdown, which then goes the docs' way. The build does it
all, for `getModule()`, and fails if a module isn't there, or one that's exported isn't listed. What's `@internal` is left out. TypeScript and Prettier aren't in the server it makes.

## Changelog

`/changelog` has what changed in each version, the latest first, from the `CHANGELOG.md` of each package: they share one
version. An entry that's in several packages' is there once, with their names, and links to its commit. Entries that only
say a package's dependencies have a new version are left out.

[src/lib/server/changelog.ts](src/lib/server/changelog.ts) reads them from the packages installed, as the docs are, for
`getChangelog()`. A new package has to be added to its list, and `CHANGELOG.md` to `files` in the package's
`package.json`. The build fails if one isn't there.

## The admin

Nothing is edited in it, for now. Signing up is closed, but the first user still can, and becomes an admin: do that as
soon as it's deployed.

## Styles

The root layout renders every page in tiny's `<Tiny>`, which gives them the admin's reset, colors, light and dark, font
and focus ring, and light or dark code. The pages have a layout of their own. It follows the window's width with CSS
`@media`, not tiny's `compact`, which is `false` on the server: a phone would get the wide layout until the page
hydrates.

## Docker

`docker compose up --build` here builds the website as an app on its own, as the playground's
[README](../playground/README.md#docker) describes, and serves it on the container's port 3000. It installs tiny from npm,
at the version in `package.json`, so it needs what that release offers. The app gets every variable in the `.env` beside
[docker-compose.yml](docker-compose.yml). Without the bucket's (`S3_ENDPOINT`, …), it isn't backed up to S3.
