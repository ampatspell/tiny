/** A module an app imports, which has a page of its own. */
export type Module = {
  /** Its name in URLs: `tiny/resources/define`. */
  name: string;
  /** Its title, in the navigation: its name, without `tiny/`. */
  title: string;
  /** What it's for, in a sentence. */
  description: string;
  /** What it's imported from: `@ampatspell/tiny/resources/define`. */
  specifier: string;
};

/** Modules shown together. */
export type ModulesGroup = {
  /** Its title, in the navigation. */
  title: string;
  /** Its modules, in the order they're shown. */
  modules: Module[];
};

const define = (name: string, description: string): Module => {
  return { name, title: name.replace(/^tiny\//, ''), description, specifier: `@ampatspell/${name}` };
};

/**
 * The modules the API docs cover, in the order they're shown: those the docs, the generators' templates and the
 * playground import, but for icons and styles. The build fails if one isn't there.
 */
export const groups: ModulesGroup[] = [
  {
    title: 'Defining an app',
    modules: [
      define(
        'tiny/roles',
        'The roles an app adds, who may upload files, and whether anyone may sign up: src/tiny/roles.ts',
      ),
      define('tiny/validate', 'Who may see which pages: src/tiny/validate.ts'),
      define('tiny/resources/define', 'What the admin edits, list and single resources: src/tiny/resources.ts'),
      define(
        'tiny/resources/defined/emails/emails',
        "A resource that lists the app's emails, each rendered with its sample",
      ),
      define('tiny/thumbnails', 'The sizes images are served in: src/tiny/thumbnails.ts'),
      define('tiny/emails', 'The emails an app sends: src/tiny/emails.ts'),
      define('tiny/events/define', 'The events the server pushes to browsers: src/tiny/events.ts'),
      define(
        'tiny/markdown/define',
        'The components markdown may use, and the theme of its code: src/tiny/markdown.ts',
      ),
      define('tiny/vite', 'The Vite plugin that embeds the backend into an app, and its options'),
    ],
  },
  {
    title: 'On the server',
    modules: [
      define(
        'tiny/server',
        "SvelteKit's hooks, and what remote functions use: the database, files, users, events and emails",
      ),
      define('tiny/database', 'Opening and migrating the database, for scripts and migrations'),
      define('tiny/errors', "The codes of the errors tiny's remote functions fail with"),
      define('tiny/client', "The backend's hook for errors in the browser"),
    ],
  },
  {
    title: 'Resources and fields',
    modules: [
      define(
        'tiny/resources/list.svelte',
        "A list resource's items in the sidebar: the class an app's own list extends",
      ),
      define(
        'tiny/resources/editor.svelte',
        "A resource's fields, and how it's saved: the class an app's own editor extends",
      ),
      define('tiny/fields/models/validator.svelte', "Validators for an editor's fields"),
      define('tiny/fields/models/errors', 'Showing an error that saving failed with beside its field'),
      define('tiny/files.svelte', 'Picking and uploading files in the browser, and their URLs'),
      define('tiny/files-grid/layout.svelte', "A grid of files: what's in it, and what's selected"),
      define('tiny/utils/schema', 'Valibot schemas for what fields and remote functions take'),
    ],
  },
  {
    title: 'Components of the admin',
    modules: [
      define('tiny/form/form.svelte', "The form an editor's page is in"),
      define('tiny/form/content/content.svelte', "A form's content, its fields one below another"),
      define('tiny/form/content/fields.svelte', 'A field with its label, or a few in a row'),
      define('tiny/list/item/label.svelte', 'A row of a list in the sidebar: a label, and a description under it'),
      define('tiny/files-grid/files-grid.svelte', 'The grid of files that a gallery is edited in'),
      define('tiny/grid/file.svelte', 'A file in a grid'),
      define('tiny/page/page.svelte', 'A page with a header, its title and buttons'),
      define('tiny/button/button.svelte', 'A button, or a link that looks as one'),
    ],
  },
  {
    title: 'Components for any page',
    modules: [
      define('tiny/markdown/markdown.svelte', 'Renders markdown'),
      define('tiny/markdown/tree.svelte', "Renders markdown that's already parsed"),
      define('tiny/markdown/parse', 'Parses markdown into the tree that markdown/tree.svelte renders'),
      define('tiny/fonts.svelte', "Loads a page's fonts from Google Fonts"),
      define('tiny/center.svelte', "Centers what's in it"),
      define('tiny/placeholder.svelte', 'An icon and a label, for a page with nothing to show'),
      define('tiny/auth/utils.svelte', 'Who is signed in, and signing in, up and out'),
      define('tiny/auth/roles', 'All the roles a user can have'),
      define('tiny/events/events.svelte', "Listening to the events the server pushes, and the browser's other tabs"),
    ],
  },
  {
    title: 'Utilities',
    modules: [
      define('tiny/utils/action.svelte', "Actions, what buttons do: whether they're disabled, hidden or busy"),
      define('tiny/utils/options.svelte', 'Objects and classes whose options stay reactive'),
      define('tiny/utils/array', 'Sorting, adding to and removing from arrays'),
      define('tiny/utils/object', "Picking and leaving out an object's keys"),
      define('tiny/utils/string', 'Slugs, sentence case and plurals'),
      define('tiny/utils/style', 'Values for inline styles'),
      define('tiny/utils/dom', 'Focus, inputs and scrolling'),
      define('tiny/utils/time', "A clock that ticks while it's read"),
      define('tiny/utils/aspect-ratio', 'The aspect ratios images are shown in'),
      define('tiny/utils/utils', 'run, the types of images, and types other modules use'),
    ],
  },
  {
    title: 'Other packages',
    modules: [
      define('tiny-images/carousel/carousel.svelte', 'A swipeable carousel of images'),
      define('tiny-images/grid/grid.svelte', 'A grid of images'),
      define('tiny-resend', "Sends the app's emails with Resend"),
      define('tiny-sentry', "Reports the app's errors to Sentry"),
      define('tiny-sentry/vite', "Uploads the app's source maps to Sentry"),
    ],
  },
];

/** All the modules, without their groups. */
export const modules = groups.flatMap((group) => group.modules);

/** The modules' names. */
export const names = modules.map((module) => module.name);
