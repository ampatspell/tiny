// What the package exports from src/lib, as package.json's `exports` names it: its public API, which apps count on. A
// module is here if the docs tell apps to use it, a generator writes an import of it, or pages an app adds to the admin
// are made with it. The rest is tiny's own: its routes import it with `#lib/…`, which needs no export.
//
// The website has a page for each, but for icons, styles and `plumbing`: add one to website/src/lib/api/modules.ts too.
// An export of a public module that's only for tiny is marked `@internal`, and the API docs leave it out.

/** The folders every file of which is public. */
export const folders = ['./icons/'];

/** Imported by the code the Vite plugin adds to an app, not by apps themselves; and the `Tiny` types, which come with `.`. */
const plumbing = ['.', './error.svelte', './hello.svelte', './tiny.svelte'];

/** The modules and styles that are public. */
export const modules = [
  ...plumbing,

  // Defining an app
  './emails',
  './events/define',
  './markdown/define',
  './resources/define',
  './resources/defined/emails/emails',
  './roles',
  './thumbnails',
  './validate',
  './vite',

  // On the server
  './client',
  './database',
  './errors',
  './server',

  // Resources and fields
  './fields/models/errors',
  './fields/models/validator.svelte',
  './files-grid/layout.svelte',
  './files.svelte',
  './resources/editor.svelte',
  './resources/list.svelte',
  './utils/schema',

  // Components of the admin
  './busy.svelte',
  './button/button.svelte',
  './center.svelte',
  './confirm',
  './files-grid/files-grid.svelte',
  './form/content/content.svelte',
  './form/content/fields.svelte',
  './form/content/rejection.svelte',
  './form/form.svelte',
  './grid/file.svelte',
  './header/button.svelte',
  './list/item/label.svelte',
  './page/page.svelte',
  './page/section.svelte',
  './placeholder.svelte',

  // For any page
  './auth/roles',
  './auth/utils.svelte',
  './events/events.svelte',
  './fonts.svelte',
  './json.svelte',
  './markdown/format',
  './markdown/markdown.scss',
  './markdown/markdown.svelte',
  './markdown/parse',
  './markdown/tree.svelte',
  './reset.scss',
  './tokens.scss',

  // Utilities
  './utils/action.svelte',
  './utils/array',
  './utils/aspect-ratio',
  './utils/dom',
  './utils/id',
  './utils/object',
  './utils/models',
  './utils/options',
  './utils/set-global',
  './utils/string',
  './utils/style',
  './utils/time',
  './utils/utils',
];
