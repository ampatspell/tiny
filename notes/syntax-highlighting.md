# Syntax highlighting in markdown

A plan, as of 2026-12-22, for highlighting fenced code in tiny's markdown with [Shiki](https://shiki.style) (4.7.0).
Once it's built, delete this file: what was decided goes in `decisions.md`, what's left in `open.md`.

It's for apps, and for tiny's website, whose docs have code in most sections: TypeScript, Svelte, SCSS and shell.
Tables are a separate item in `open.md`.

## Why Shiki

- It uses VS Code's TextMate grammars, so Svelte, with its script and style, highlights as it does in the editor.
  Prism's and highlight.js's Svelte grammars are the community's, and regex-based approximations.
- `highlighter.codeToHast()` gives hast, which is what `parse()` already makes, and is synchronous once the
  highlighter, its languages and its themes are loaded.
- Its JavaScript regex engine, `shiki/engine/javascript`, needs no WASM.
- A theme's colors can be `light-dark()`, which follows the page's `color-scheme`, for a pair of themes later.

## How markdown works now

`backend/src/lib/markdown`:

- `parse.ts`: `loadMarkdown()` loads the parser once, on first use, in a chunk of its own in the browser, and resolves
  to `{ parse }`, which is synchronous. `parse(source)` is mdast (`fromMarkdown`, with components and strikethrough),
  then hast (`toHast`), sanitized, without positions. A fenced block becomes `pre > code.language-ts > text`.
- `_node.svelte` renders any hast element as it is, with `svelte:element` and `attributes()` from `_render.ts`, which
  passes `style` and `className` through.
- `markdown.svelte` parses where it renders, the browser included; `tree.svelte` renders a tree parsed elsewhere, such
  as on the server, which keeps the parser out of a page's browser code.
- `virtual:tiny/markdown` (`vite/src/modules/markdown.ts`) exports `components`, the default export of the app's
  `src/tiny/markdown.ts`.

## The design

### Variants

Markdown renders in more than one place: the admin's Preview, and the app's pages, which may be of more than one kind,
such as a blog and its docs. Each is a variant, by name, and each can look different: its components know which they're
in, and its code can have a theme of its own.

- `default` and `backend`, the admin, always exist. `default` is the variant markdown is in when none is chosen, such
  as on the app's pages, and its options are every other variant's too. An app sets them in `defineMarkdown()`'s
  `variants`, and adds variants of its own there:

  ```ts
  // src/tiny/markdown.ts
  export default defineMarkdown({
    components: {
      Goose: component({ component: Goose }),
    },
    variants: {
      default: { highlight: { theme: 'github-light' } },
      docs: { highlight: { theme: 'nord' } },
      email: { highlight: false },
    },
  });
  ```

  Here the app's pages and `backend` are `github-light`, `docs` is `nord`, and `email`'s code is plain.

- A variant's options are `{ ...variants.default, ...variants[name] }`, option by option: a variant's `highlight`
  replaces `default`'s whole, and `highlight: false` turns it off. `backend` needs no entry: without one, it's
  `default`. `docs: {}` only names a variant, to be `default` too.
- For the app's pages to look different from the rest, they're parsed in a variant of their own, such as `site`:
  `default` is the base, not a variant to override on its own.
- `variants` is optional. Without it, a variant's options, only `highlight` for now, can go beside `components`, and
  are `default`'s, so every variant's:

  ```ts
  export default defineMarkdown({
    components: {
      Goose: component({ component: Goose }),
    },
    highlight: { theme: 'github-light' },
  });
  ```

  That's `variants: { default: { highlight: … } }`, for an app that needs no variants of its own. It's one or the
  other: with `variants`, options beside `components` are a type error, so `default`'s are only ever in one place.
  Without either, `default` and `backend` have no options: code is plain.

- "Variant", not "context", which is Svelte's. Files have variants too, their thumbnails (`Tiny.Thumbnail`): in code and
  docs, markdown's are always `MarkdownVariant` in types, and `variant` only inside `markdown/`.
- The names are typed: `Tiny.MarkdownVariant` is `'default' | 'backend'` and the keys of `variants`, if any, from
  `Tiny.Register`'s `markdown: typeof import('./markdown').default`, which `tiny.d.ts` gains. Any string until it's
  registered, as `Tiny.Thumbnail` is.
- A variant is chosen where markdown is parsed: `parse(source, { variant })`, `default` without one. The theme colors
  the code as it's highlighted, so a tree is for its variant, and keeps its name, in `tree.data.variant`: `tree.svelte`
  takes no `variant`, and a tree parsed on the server for `docs` renders as `docs`. Another variant parses again. A
  tree without `data.variant`, such as one parsed before this and kept, renders as `default`. The field is typed by
  extending hast's `RootData` (`declare module 'hast' { interface RootData { … } }`).
- `markdown.svelte` takes `variant`: by default `backend` in the admin (`isBackend()`), `default` elsewhere.
- Each component gets `variant` as a prop, beside its attributes and `children`. `tree.svelte` sets it with
  `createContext`, and `_node.svelte` passes it on. A component's `schema` gives its props without `children` and
  `variant`, and a tag's attribute named `variant` is an error, as tiny's prop would hide it.

### Off unless a variant picks a theme

Highlighting is a variant's, and off by default: a variant without `highlight`, its own or `default`'s, leaves code
plain, as now. Nothing of Shiki loads until a variant with a theme parses a fenced block.

- One theme a variant, for now: code looks the same in light and dark. A pair, `theme: { light, dark }`, can come
  later.
- A theme is a name of Shiki's (`BundledTheme`), or a function that imports one of the app's own: see Themes below.
- Not in the Vite plugin's options, for now: `tiny()` in `vite.config.ts` doesn't change.

### Highlighted in parse

`toHast` takes `handlers`. One for `code` runs the default (`defaultHandlers.code` from `mdast-util-to-hast`), then
replaces the `code` element's text with the `code` children of `highlighter.codeToHast(value, { lang, … })`:
`span.line`s of `span`s, each with its color in `style`, and newlines between them as text.

Shiki's own `pre` is dropped, with its class and `tabindex`, but its `style`, the theme's background and foreground,
goes on markdown's `pre`: the token colors are made for that background, and a dark theme's are unreadable on a light
page's `--markdown-code-background`. `.markdown pre` styles the rest of it as now.

A block without a language, or with one Shiki doesn't have, is highlighted as `text`, which Shiki has built in: no
token colors, but the theme's background and foreground, so every block on a page looks the same. Inline code isn't
highlighted, and keeps `--markdown-code-background`.

So a tree parsed on the server comes highlighted, and only `variant` is new in `_node.svelte` and `tree.svelte`.

### Languages, as markdown uses them

An app doesn't list its languages: a language loads the first time a fenced block names it, and stays loaded.

So `parse` becomes async:

1. `fromMarkdown`, as now.
2. Without a theme in the variant, or without a fenced block, straight on to 4, loading nothing. Otherwise the
   languages of the tree's `code` nodes, lowercased, that Shiki has: the keys of `bundledLanguages` from `shiki/langs`,
   aliases included (`ts`, `sh`). Looked up with `Object.hasOwn`, as `_render.ts` looks up components: the language is
   the user's, and ` ```constructor ` would otherwise find `Object.prototype.constructor`.
3. The highlighter, made on first use, then the variant's theme and each of those languages it hasn't loaded, with
   `highlighter.loadLanguage(bundledLanguages[name])`. Each is a dynamic import: the build has a chunk for each language
   Shiki has, and the browser loads those used. A language's promise is kept, so two parses that meet it at once load it
   once. A language loads what it embeds: `svelte` loads `javascript`, `typescript`, `css` and `postcss`.
4. `toHast`, with the `code` handler, which is synchronous now that its languages are loaded.

`loadMarkdown()` still loads the parser, once, and resolves to `{ parse }`. What changes for an app is `await`:
`const { tree, error } = await parse(source, { variant: 'docs' })`. `markdown.svelte` has
`$derived(await markdown.parse(source, { variant }))`.

Markdown decides which grammars load, in the browser and on the server, the users' markdown too. That's bounded by
Shiki's own languages, each loaded once.

An app can't limit which languages highlight. If one needs to, an option can come later.

### When highlighting fails

Highlighting never fails a parse: a block it can't highlight is `text`, in the theme's background and foreground, as a
block without a language is. Without that, `parse` would reject, and the whole document would be an error. It can fail:

- A language's chunk doesn't load, such as in the Preview on a bad network. Its promise is dropped, not kept, so a later
  parse tries again.
- A grammar the JavaScript engine can't compile: it doesn't take every Oniguruma pattern, and the users' markdown can
  name any of Shiki's languages. The engine is made with `forgiving: true`, which skips the patterns it can't take; a
  grammar that still throws, in `loadLanguage` or `codeToHast`, leaves its block `text`.
- The variant's theme doesn't load: the variant's blocks are plain, as without a theme, and a later parse tries again.

Each failure is logged with `console.error`, once a language or theme, in the browser or on the server.

### Where it runs

`parse` reads the variants from `virtual:tiny/markdown`, so it runs in code Vite builds: the browser, the server's
requests, and the app's jobs (`startJob()` from `@ampatspell/tiny/server`), which are the app's own code, in the same
build and process. It needs no request, as `getRequestEvent()` would, so a job highlights as a request does. A plain Node
script outside the build can't import it; if one needs to, `parse` could take a variant's options instead of a name.

The highlighter is one for the process: on the server, languages and themes loaded by one request, or job, stay loaded
for the next.

### defineMarkdown takes an object

`defineMarkdown()` takes an object, `{ components, variants? }` or `{ components, ...options }`, instead of a function
that gives the components: `components` is the record the function gave, and `variants` or the options as above. Its
default export is that object, so `virtual:tiny/markdown` reads them from it, as Themes below says.

An app's `markdown.ts` that passes a function has to pass `{ components: { … } }` instead. `tiny check` shows it, as a
type error in `markdown.ts`; without the check, markdown would just have no components.

### Themes

`virtual:tiny/markdown` exports `variants` beside `components`, both from `defineMarkdown()`'s object. Without
`variants`, the options beside `components` are `default`'s:

```js
const { components = {}, variants: named, ...options } = /* the default export of src/tiny/markdown.ts */ ?? {};

export { components };
export const variants = named ?? { default: options };
```

A variant's theme loads the first time the variant highlights, once. tiny resolves it itself, then gives it to
`highlighter.loadTheme()`, under a name it picks: Shiki keys the themes it has loaded by their `name`, and
`loadTheme()` gives nothing back, so after an import there'd be no name to pass to `codeToHast`. Two of the app's
themes with the same `name`, or none, or one named as a bundled theme is, would also be taken for one another.

- A name loads with `bundledThemes[name]()` from `shiki/themes`, and keeps its name: bundled names are unique.
- A theme of the app's own is a function that imports it, `() => import('./themes/mine.json')`, typed with Shiki's
  `ThemeInput`, which takes such a function. tiny calls it, takes the module's `default` (or the theme, if it gives
  one), and loads it as `{ ...theme, name: 'tiny-1' }`, numbered in the order they load.
- Each is kept by what the variant names, the name or the function, in a `Map` of promises of the name to highlight
  with. `backend` without an entry has `default`'s options, the same function, so both use one loaded theme.

A theme is a TextMate theme, as VS Code's are: Shiki reads its rules from `settings` (a `.tmTheme`'s key) or
`tokenColors` (VS Code's), and its default colors from the rule without a `scope`, or from `editor.foreground` and
`editor.background`. Besides Shiki's bundled themes, an app can name a JSON file of its own:

- VS Code's JSON, without comments: Vite's JSON import doesn't take them, so strip them from the file first. A theme's
  `include` of another file isn't followed.
- A `.tmTheme` is a plist, which Shiki doesn't read: convert it to JSON once, with the `plist` package, for example.
- A theme without `type` counts as `dark`.
- Languages of the app's own (a `.tmLanguage.json`) could be named the same way, in an option of their own. Not now.

### Loading

`shiki/langs`, the highlighter and a variant's theme load when a tree first has a fenced block in a variant with a
theme. The highlighter, from `shiki/core` and `shiki/engine/javascript`:

```ts
createHighlighterCore({ langs: [], themes: [], engine: createJavaScriptRegexEngine({ forgiving: true }) });
```

Without a variant with a theme, nothing of Shiki is imported.

What the browser loads, gzipped, measured from the 4.7.0 packages' files, not a build:

| Part                                                     | Size         |
| -------------------------------------------------------- | ------------ |
| `shiki/langs`, the languages' names and imports          | not measured |
| `@shikijs/core`                                          | 15 KB        |
| The JavaScript engine (`oniguruma-to-es`, with the rest) | about 20 KB  |
| `typescript`, `javascript`                               | 16 KB each   |
| `css`, `scss`, `svelte`, `shellscript`                   | 12, 4, 3, 6  |
| A theme, such as `github-light`                          | 2 KB         |

About 100 KB for the docs' languages, on top of the parser, and less for markdown that uses fewer. The admin's Preview
loads them as they're typed; a public page that renders a tree parsed on the server loads none of it, whatever its
variant's theme. A page with `markdown.svelte` parses again in the browser as it hydrates, so it loads Shiki and the
block's languages before that part of the page is interactive, as it loads the parser now.

### Colors

`codeToHast(value, { lang, theme })` gives each token its color, `color:#D73A49`, and the `pre` the theme's background
and foreground. They don't follow `color-scheme`: a dark theme is dark on a light page, and the other way around.
Nothing in `markdown.scss` has to change for it.

Later, a pair: `themes: { light, dark }` and `defaultColor: 'light-dark()'` give each color as `light-dark(#…, #…)`,
which follows `color-scheme`, still without `@media`.

## Changes, by file

- `backend/package.json`: `shiki` in `dependencies`.
- `backend/src/lib/markdown/parse.ts`: `parse(source, { variant })`, async, the highlighter, the variants' themes,
  resolved and named by tiny, and the languages loaded on first use, and the `code` handler, a block that fails falling
  back to `text`. The tree's `data.variant`, typed in hast's `RootData`. `MarkdownResult` is `Awaited<…>` of what
  `parse` gives.
- `backend/src/lib/markdown/markdown.svelte`: `variant`, its default, and `$derived(await markdown.parse(…))`.
- `backend/src/lib/markdown/tree.svelte` and `_node.svelte`: the tree's variant, set with `createContext` and passed to
  each component. `_render.ts`: `resolve` refuses an attribute named `variant`.
- `backend/src/lib/markdown/define.ts`: `defineMarkdown()` takes `{ components, variants? }` or
  `{ components, ...options }`, a union, with a type for a variant's options, `highlight: false` included, and its
  doc's example. A `schema` gives props without `children` and `variant`.
- `backend/src/lib/index.ts`: `Tiny.MarkdownVariant`, and `markdown` in `Register`'s doc.
- `vite/src/modules/markdown.ts`: `components` and `variants` from the default export's fields. `vite/client.d.ts`:
  `variants`' declaration.
- `vite/src/constants.ts`: `shiki/core` and `shiki/engine/javascript` in `BACKEND_CLIENT_DEPS`, for `optimizeDeps`.
  Whether `shiki/langs` and `@shikijs/themes`, whose imports are dynamic, need to be there too, see in dev.
- `backend/docs/markdown.md`: `await parse(source, { variant })`, `defineMarkdown()` with an object, variants and
  `default`, a component's `variant` prop, and highlighting: turned on by a variant's theme, and the languages, loaded
  as they're used. `backend/agents.md`: a line on variants, if it covers markdown.
- `cli/templates/bootstrap`: `markdown.ts` with `defineMarkdown({ components: { … } })`. No `variants`: new apps' code
  is plain. `tiny.d.ts`: `markdown` in `Register`. Its `README.md`'s line on `markdown.ts`, and `backend/README.md`'s
  table of `src/tiny` files.
- `playground`: its `markdown.ts` with `components` and a few `variants`, `tiny.d.ts` as the template's, a component
  that shows its `variant`, and fenced blocks in `_admin/(nav)/markdown/+page.svelte`, which shows everything markdown
  renders.
- A changeset, `minor`, saying what changes for apps: `await parse(source)`, `defineMarkdown({ components })`, and
  `markdown` in `tiny.d.ts`, which `tiny generate bootstrap` copies again.

## Open questions

- **The tree's size.** A tree parsed on the server is sent to the browser: each token is an element with a `style`,
  `color:#D73A49`. A 40-line block is a few hundred of them. Measure; if it's too much, give tokens
  classes instead, with Shiki's `transformerStyleToClass` and its CSS in the page.
- **`shiki/langs`' size.** It names about 200 languages, each with its import. Measure it; if it's large, a list of
  the names, made when tiny builds, could stand in for it until a block names one.
- **`$derived(await …)` in `markdown.svelte`.** As `$derived(await query())`, `result` may be `undefined` until the
  first parse: if so, render inside `{#if result}`. While a language loads, the last render should stay, and a slower,
  older parse shouldn't replace a newer one: check both in the Preview.
- **A JSON import as a `ThemeInput`.** TypeScript types a JSON import's `type` as `string`, not `'light' | 'dark'`, so
  `() => import('./mine.json')` may not type-check. If not, `defineMarkdown()`'s type takes a looser shape, or the doc
  shows a cast.
- **Variants at render instead.** Shiki can highlight with every variant's theme at once, with
  `themes: { default, backend, docs }` and `defaultColor: false`: each token gets a `--shiki-docs:#…` for each
  variant, and `_render.ts` would pick the variant's color as it renders. Then one tree renders in any variant; but
  each token carries a color per variant. Parse-time is simpler: decide once an app needs one tree in two variants.
- **A component's `variant` without a registered `markdown`.** `Tiny.MarkdownVariant` is any string, so a component's
  prop is `string` until `tiny.d.ts` registers it.
- **`Tiny.MarkdownVariant` from components that use it.** `markdown.ts` imports components whose props have
  `variant: Tiny.MarkdownVariant`, which comes from `markdown.ts`'s default export. A model in plain TypeScript,
  with a component with a `schema` and `Register`'s `markdown`, type-checks without a circular type, and rejects an
  unknown variant. Svelte's components are typed a little differently: confirm with `npm run check` on the playground.
- **A copy button, line numbers, a block's file name.** Not now. The `meta` after a fence's language
  (` ```ts title="a.ts" `) is on the mdast node, for later.

## Checking it

No tests: `npm run flc`, then in the playground:

- `/_admin` → Markdown: each language highlighted, an unknown one and one without a language in the theme's colors,
  inline code plain.
- A markdown field's Preview: typing a fenced block with a language loads it, then highlights it, the last render shown
  meanwhile.
- A dark theme on the playground's light pages, and a light one: each readable, its background on the block.
- `highlight` beside `components`, without `variants`: a page and the admin's Preview in its theme. Both it and
  `variants`: a type error.
- Variants: a page in `default`'s theme, and the admin's Preview too without a `backend` entry; one parsed on the server
  for `docs` in its; a variant with `highlight: false` plain. A component shows the variant it's in.
  `parse(source, { variant: 'nope' })` and a tag with `variant="…"` are errors, the first in `npm run check`.
- A theme of the playground's own, imported from a JSON file: it loads. Two of its own with the same `name`, in two
  variants: each in its colors.
- Failures: the Preview offline, typing a block in a language not yet loaded, and a theme whose import throws: the
  document renders, those blocks plain, and once back online a later parse highlights them.
- A job (`startJob()`) that parses markdown with a theme: highlighted, as in a request.
- Without any variant's `highlight`: fenced blocks plain, as now, and the network tab shows nothing of Shiki loaded.
- `npm run build -w playground`: the browser's chunks, to check the sizes above.
