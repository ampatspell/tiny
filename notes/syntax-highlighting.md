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

### Contexts

Markdown renders in more than one place: the admin's Preview, and the app's pages, which may be of more than one kind,
such as a blog and its docs. Each is a context, by name, and each can look different: its components know which they're
in, and its code can have a theme of its own.

- `default` and `backend`, the admin, always exist. `default` is the context markdown is in when none is chosen, such
  as on the app's pages, and its options are every other context's too. An app sets them in `defineMarkdown()`'s
  `contexts`, and adds contexts of its own there:

  ```ts
  // src/tiny/markdown.ts
  export default defineMarkdown({
    components: {
      Goose: component({ component: Goose }),
    },
    contexts: {
      default: { highlight: { theme: 'github-light' } },
      docs: { highlight: { theme: 'nord' } },
      email: { highlight: false },
    },
  });
  ```

  Here the app's pages and `backend` are `github-light`, `docs` is `nord`, and `email`'s code is plain.

- A context's options are `{ ...contexts.default, ...contexts[name] }`, option by option: a context's `highlight`
  replaces `default`'s whole, and `highlight: false` turns it off. `backend` needs no entry: without one, it's
  `default`. `docs: {}` only names a context, to be `default` too.
- For the app's pages to look different from the rest, they're parsed in a context of their own, such as `site`:
  `default` is the base, not a context to override on its own.
- `contexts` is optional. Without it, a context's options, only `highlight` for now, can go beside `components`, and
  are `default`'s, so every context's:

  ```ts
  export default defineMarkdown({
    components: {
      Goose: component({ component: Goose }),
    },
    highlight: { theme: 'github-light' },
  });
  ```

  That's `contexts: { default: { highlight: … } }`, for an app that needs no contexts of its own. It's one or the
  other: with `contexts`, options beside `components` are a type error, so `default`'s are only ever in one place.
  Without either, `default` and `backend` have no options: code is plain.

- The names are typed: `Tiny.MarkdownContext` is `'default' | 'backend'` and the keys of `contexts`, if any, from
  `Tiny.Register`'s `markdown: typeof import('./markdown').default`, which `tiny.d.ts` gains. Any string until it's
  registered, as `Tiny.Thumbnail` is.
- A context is chosen where markdown is parsed: `parse(source, { context })`, `default` without one. The theme colors
  the code as it's highlighted, so a tree is for its context, and keeps its name, in `tree.data.context`: `tree.svelte`
  takes no `context`, and a tree parsed on the server for `docs` renders as `docs`. Another context parses again.
- `markdown.svelte` takes `context`: by default `backend` in the admin (`isBackend()`), `default` elsewhere.
- Each component gets `context` as a prop, beside its attributes and `children`. `tree.svelte` sets it with
  `createContext`, and `_node.svelte` passes it on. A component's `schema` gives its props without `children` and
  `context`, and a tag's attribute named `context` is an error, as tiny's prop would hide it.

### Off unless a context picks a theme

Highlighting is a context's, and off by default: a context without `highlight`, its own or `default`'s, leaves code
plain, as now. Nothing of Shiki loads until a context with a theme parses a fenced block.

- One theme a context, for now: code looks the same in light and dark. A pair, `theme: { light, dark }`, can come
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

So a tree parsed on the server comes highlighted, and only `context` is new in `_node.svelte` and `tree.svelte`.

### Languages, as markdown uses them

An app doesn't list its languages: a language loads the first time a fenced block names it, and stays loaded.

So `parse` becomes async:

1. `fromMarkdown`, as now.
2. Without a theme in the context, or without a fenced block, straight on to 4, loading nothing. Otherwise the
   languages of the tree's `code` nodes, lowercased, that Shiki has: the keys of `bundledLanguages` from `shiki/langs`,
   aliases included (`ts`, `sh`).
3. The highlighter, made on first use, then the context's theme and each of those languages it hasn't loaded, with
   `highlighter.loadLanguage(bundledLanguages[name])`. Each is a dynamic import: the build has a chunk for each language
   Shiki has, and the browser loads those used. A language's promise is kept, so two parses that meet it at once load it
   once. A language loads what it embeds: `svelte` loads `javascript`, `typescript`, `css` and `postcss`.
4. `toHast`, with the `code` handler, which is synchronous now that its languages are loaded.

`loadMarkdown()` still loads the parser, once, and resolves to `{ parse }`. What changes for an app is `await`:
`const { tree, error } = await parse(source, { context: 'docs' })`. `markdown.svelte` has
`$derived(await markdown.parse(source, { context }))`.

Markdown decides which grammars load, in the browser and on the server, the users' markdown too. That's bounded by
Shiki's own languages, each loaded once.

An app can't limit which languages highlight. If one needs to, an option can come later.

### defineMarkdown takes an object

`defineMarkdown()` takes an object, `{ components, contexts? }` or `{ components, ...options }`, instead of a function
that gives the components: `components` is the record the function gave, and `contexts` or the options as above. Its
default export is that object, so `virtual:tiny/markdown` reads them from it, as Themes below says.

An app's `markdown.ts` that passes a function has to pass `{ components: { … } }` instead. `tiny check` shows it, as a
type error in `markdown.ts`; without the check, markdown would just have no components.

### Themes

`virtual:tiny/markdown` exports `contexts` beside `components`, both from `defineMarkdown()`'s object. Without
`contexts`, the options beside `components` are `default`'s:

```js
const { components = {}, contexts: named, ...options } = /* the default export of src/tiny/markdown.ts */ ?? {};

export { components };
export const contexts = named ?? { default: options };
```

A context's theme loads with `highlighter.loadTheme()` the first time the context highlights, once:

- A name loads with `bundledThemes[name]()` from `shiki/themes`.
- A theme of the app's own is a function that imports it, `() => import('./themes/mine.json')`, typed with Shiki's
  `ThemeInput`, which takes such a function.

A theme is a TextMate theme, as VS Code's are: Shiki reads its rules from `settings` (a `.tmTheme`'s key) or
`tokenColors` (VS Code's), and its default colors from the rule without a `scope`, or from `editor.foreground` and
`editor.background`. Besides Shiki's bundled themes, an app can name a JSON file of its own:

- VS Code's JSON, without comments: Vite's JSON import doesn't take them, so strip them from the file first. A theme's
  `include` of another file isn't followed.
- A `.tmTheme` is a plist, which Shiki doesn't read: convert it to JSON once, with the `plist` package, for example.
- A theme without `type` counts as `dark`.
- Languages of the app's own (a `.tmLanguage.json`) could be named the same way, in an option of their own. Not now.

### Loading

`shiki/langs`, the highlighter and a context's theme load when a tree first has a fenced block in a context with a
theme. The
highlighter, from `shiki/core` and `shiki/engine/javascript`:

```ts
createHighlighterCore({ langs: [], themes: [], engine: createJavaScriptRegexEngine() });
```

Without a context with a theme, nothing of Shiki is imported.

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
context's theme.

### Colors

`codeToHast(value, { lang, theme })` gives each token its color, `color:#D73A49`, and the `pre` the theme's background
and foreground. They don't follow `color-scheme`: a dark theme is dark on a light page, and the other way around.
Nothing in `markdown.scss` has to change for it.

Later, a pair: `themes: { light, dark }` and `defaultColor: 'light-dark()'` give each color as `light-dark(#…, #…)`,
which follows `color-scheme`, still without `@media`.

## Changes, by file

- `backend/package.json`: `shiki` in `dependencies`.
- `backend/src/lib/markdown/parse.ts`: `parse(source, { context })`, async, the highlighter, the contexts' themes and
  the languages loaded on first use, and the `code` handler. The tree's `data.context`. `MarkdownResult` is
  `Awaited<…>` of what `parse` gives.
- `backend/src/lib/markdown/markdown.svelte`: `context`, its default, and `$derived(await markdown.parse(…))`.
- `backend/src/lib/markdown/tree.svelte` and `_node.svelte`: the tree's context, set with `createContext` and passed to
  each component. `_render.ts`: `resolve` refuses an attribute named `context`.
- `backend/src/lib/markdown/define.ts`: `defineMarkdown()` takes `{ components, contexts? }` or
  `{ components, ...options }`, a union, with a type for a context's options, `highlight: false` included, and its
  doc's example. A `schema` gives props without `children` and `context`.
- `backend/src/lib/index.ts`: `Tiny.MarkdownContext`, and `markdown` in `Register`'s doc.
- `vite/src/modules/markdown.ts`: `components` and `contexts` from the default export's fields. `vite/client.d.ts`:
  `contexts`' declaration.
- `vite/src/constants.ts`: `shiki/core` and `shiki/engine/javascript` in `BACKEND_CLIENT_DEPS`, for `optimizeDeps`.
  Whether `shiki/langs` and `@shikijs/themes`, whose imports are dynamic, need to be there too, see in dev.
- `backend/docs/markdown.md`: `await parse(source, { context })`, `defineMarkdown()` with an object, contexts and
  `default`, a component's `context` prop, and highlighting: turned on by a context's theme, and the languages, loaded
  as they're used. `backend/agents.md`: a line on contexts, if it covers markdown.
- `cli/templates/bootstrap`: `markdown.ts` with `defineMarkdown({ components: { … } })`. No `contexts`: new apps' code
  is plain. `tiny.d.ts`: `markdown` in `Register`. Its `README.md`'s line on `markdown.ts`, and `backend/README.md`'s
  table of `src/tiny` files.
- `playground`: its `markdown.ts` with `components` and a few `contexts`, `tiny.d.ts` as the template's, a component
  that shows its `context`, and fenced blocks in `_admin/(nav)/markdown/+page.svelte`, which shows everything markdown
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
- **Contexts at render instead.** Shiki can highlight with every context's theme at once, with
  `themes: { default, backend, docs }` and `defaultColor: false`: each token gets a `--shiki-docs:#…` for each
  context, and `_render.ts` would pick the context's color as it renders. Then one tree renders in any context; but
  each token carries a color per context. Parse-time is simpler: decide once an app needs one tree in two contexts.
- **The name.** "Context" is also Svelte's, and `tree.svelte` sets the markdown context with a Svelte context. If that
  reads badly in the code, `surface` or `place` are other names.
- **A component's `context` without a registered `markdown`.** `Tiny.MarkdownContext` is any string, so a component's
  prop is `string` until `tiny.d.ts` registers it.
- **A copy button, line numbers, a block's file name.** Not now. The `meta` after a fence's language
  (` ```ts title="a.ts" `) is on the mdast node, for later.

## Checking it

No tests: `npm run flc`, then in the playground:

- `/_admin` → Markdown: each language highlighted, an unknown one and one without a language in the theme's colors,
  inline code plain.
- A markdown field's Preview: typing a fenced block with a language loads it, then highlights it, the last render shown
  meanwhile.
- A dark theme on the playground's light pages, and a light one: each readable, its background on the block.
- `highlight` beside `components`, without `contexts`: a page and the admin's Preview in its theme. Both it and
  `contexts`: a type error.
- Contexts: a page in `default`'s theme, and the admin's Preview too without a `backend` entry; one parsed on the server
  for `docs` in its; a context with `highlight: false` plain. A component shows the context it's in.
  `parse(source, { context: 'nope' })` and a tag with `context="…"` are errors, the first in `npm run check`.
- A theme of the playground's own, imported from a JSON file: it loads.
- Without any context's `highlight`: fenced blocks plain, as now, and the network tab shows nothing of Shiki loaded.
- `npm run build -w playground`: the browser's chunks, to check the sizes above.
