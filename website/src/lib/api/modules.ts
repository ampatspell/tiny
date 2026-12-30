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
 * The modules the API docs cover, in the order they're shown: all that the packages an app imports export, but for icons
 * and styles, and `tiny-server`, whose services `tiny/server` gives an app. The build fails if one of
 * `@ampatspell/tiny`'s isn't here, or one that's here isn't there.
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
      define(
        'tiny/resources/defined/jobs/jobs',
        "A resource that lists the app's background jobs, with how each is doing",
      ),
      define('tiny/resources/defined/users/users', "A resource that lists the app's users, to add, change and delete"),
      define('tiny/thumbnails', 'The sizes images are served in: src/tiny/thumbnails.ts'),
      define('tiny/emails', 'The emails an app sends: src/tiny/emails.ts'),
      define('tiny/jobs', 'The jobs an app runs in the background: src/tiny/jobs.ts'),
      define('tiny/events/define', 'The events the server pushes to browsers: src/tiny/events.ts'),
      define(
        'tiny/markdown/define',
        'The components markdown may use, and the theme of its code: src/tiny/markdown.ts',
      ),
      define(
        'tiny/theme',
        "tiny's colors, light and dark, its font and sizes, and highlighted code: src/tiny/theme.ts",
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
      define('tiny/database', "The types of the server's own tables, which the app's extend"),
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
      define('tiny/fields/index.svelte', "The fields of a form of the app's own, outside an editor"),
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
      define('tiny/tiny.svelte', "Has the admin's components work and look as they do there on an app's own pages"),
      define('tiny/form/form.svelte', "The form an editor's page is in"),
      define('tiny/form/header.svelte', "A form's title, and buttons beside it"),
      define('tiny/form/actions.svelte', "A form's buttons, in a row"),
      define('tiny/form/content/content.svelte', "A form's content, its fields one below another"),
      define('tiny/form/content/fields.svelte', 'A field with its label, or a few in a row'),
      define('tiny/form/content/rejection.svelte', 'Why saving a part of a form was rejected'),
      define('tiny/list/item/label.svelte', 'A row of a list in the sidebar: a label, and a description under it'),
      define('tiny/files-grid/files-grid.svelte', 'The grid of files that a gallery is edited in'),
      define('tiny/grid/file.svelte', 'A file in a grid'),
      define('tiny/page/page.svelte', 'A page with a header, its title and buttons'),
      define(
        'tiny/page/accessories/spacer.svelte',
        "More space between two of a header's accessories, with a line or without",
      ),
      define('tiny/page/accessories/user.svelte', "The signed-in user's email and role, for a page's header"),
      define('tiny/page/section.svelte', 'A part of a page, with a title, and a line under it'),
      define('tiny/button/button.svelte', 'A button, or a link that looks as one'),
      define('tiny/button/specific/theme.svelte', "The dashboard's switch, for light, dark or as the system is"),
      define('tiny/header/button.svelte', "A button in a page's header: an icon, with its label in a tooltip"),
      define('tiny/input.svelte', 'A text input, or a textarea, without a field'),
      define('tiny/checkbox.svelte', 'A checkbox, without a field'),
      define('tiny/dropdown/basic/dropdown.svelte', 'Picks one of a few items, without a field'),
      define('tiny/dropdown/basic/content.svelte', "A menu's items, for a popup"),
      define('tiny/dropdown/content/clickable.svelte', 'Opens a popup beside what it renders, such as a button'),
      define('tiny/floating/floaters/model.svelte', "Opens a popup from code, and waits for what's picked in it"),
      define('tiny/floating/position', 'Where a popup opens'),
      define('tiny/floating/tooltip.svelte', "A tooltip on what's in it"),
      define('tiny/card.svelte', "What a popup's content is on"),
      define('tiny/confirm', 'Asks to confirm something, in a popup'),
      define('tiny/busy.svelte', "Keeps a page's buttons from being pressed while something runs"),
      define('tiny/placeholder.svelte', 'An icon and a label, for a page with nothing to show'),
      define('tiny/center.svelte', "Centers what's in it"),
    ],
  },
  {
    title: 'Components for any page',
    modules: [
      define('tiny/markdown/markdown.svelte', 'Renders markdown'),
      define('tiny/markdown/tree.svelte', "Renders markdown that's already parsed"),
      define('tiny/markdown/parse', 'Parses markdown into the tree that markdown/tree.svelte renders'),
      define('tiny/markdown/format', 'Formats markdown with Prettier'),
      define('tiny/fonts.svelte', "Loads a page's fonts from Google Fonts"),
      define('tiny/json.svelte', 'Shows a value as JSON, for debugging'),
      define('tiny/auth/utils.svelte', 'Who is signed in, and signing in, up and out'),
      define('tiny/auth/roles', 'All the roles a user can have'),
      define(
        'tiny/color-scheme.svelte',
        'Which color scheme is picked, and which one shows, light or dark, and picking one',
      ),
      define('tiny/events/events.svelte', "Listening to the events the server pushes, and the browser's other tabs"),
    ],
  },
  {
    title: 'Utilities',
    modules: [
      define('tiny/utils/action.svelte', "Actions, what buttons do: whether they're disabled, hidden or busy"),
      define('tiny/utils/models', "Classes for an app's own models, which say what they are in a log"),
      define('tiny/utils/options', 'Options that stay reactive'),
      define('tiny/utils/array', "Sorting, adding and removing, finding the next one, and leaving out what isn't set"),
      define('tiny/utils/object', 'Whether an object has any keys'),
      define('tiny/utils/id', 'Ids for what an app adds'),
      define(
        'tiny/utils/string',
        'Slugs, plurals, capitals, sentence case, and template literals without their indentation',
      ),
      define('tiny/utils/style', 'Images, pixels and objects in inline styles'),
      define('tiny/utils/dom', 'What has the focus, where an event happened, and scrolling to the top'),
      define('tiny/utils/set-global', "Sets values on window, to look at in the browser's console"),
      define('tiny/utils/time', "A clock that ticks while it's read"),
      define('tiny/utils/aspect-ratio', 'The aspect ratios images are shown in'),
      define('tiny/utils/utils', 'A const with a condition, the types of images, and fitting a width'),
    ],
  },
  {
    title: 'Other packages',
    modules: [
      define(
        'tiny-server',
        "What tiny runs on: the services behind tiny/server's getFiles(), getUsers(), getAuth() and getEvents(), and the database, its migrations and backups",
      ),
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
