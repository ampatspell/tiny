/** A doc, which has a page of its own. */
export type Doc = {
  /** Its name in URLs: `/docs/fields`. */
  name: string;
  /** Its title, in the navigation. */
  title: string;
  /** What it covers, in a sentence. */
  description: string;
  /** Its file in the repository: `backend/docs/fields.md`. */
  source: string;
};

/** Docs shown together. */
export type DocsGroup = {
  /** Its title, in the navigation. */
  title: string;
  /** Its docs, in the order they're shown. */
  docs: Doc[];
};

/** The docs, in the order they're shown. The build fails if one of `backend/docs` isn't here. */
export const groups: DocsGroup[] = [
  {
    title: 'Guides',
    docs: [
      {
        name: 'getting-started',
        title: 'Getting started',
        description: 'A new app with tiny in it, then posts of your own, in the admin and on the site',
        source: 'backend/docs/guides/getting-started.md',
      },
    ],
  },
  {
    title: 'Building an app',
    docs: [
      {
        name: 'tiny',
        title: 'What an app defines',
        description: 'The files in src/tiny, their types, Tailwind, and what the package exports',
        source: 'backend/README.md',
      },
      {
        name: 'resources',
        title: 'Resources',
        description: 'What the admin edits: list and single resources, their lists and editors',
        source: 'backend/docs/resources.md',
      },
      {
        name: 'fields',
        title: 'Fields',
        description: "An editor's fields, rendering and saving them, and why a save failed",
        source: 'backend/docs/fields.md',
      },
      {
        name: 'pages',
        title: "An app's own pages",
        description: "The admin's components, fields and popups on pages outside it",
        source: 'backend/docs/pages.md',
      },
      {
        name: 'models',
        title: 'Models',
        description: 'Classes with reactive state, and options that follow it',
        source: 'backend/docs/models.md',
      },
      {
        name: 'server',
        title: 'Server',
        description: "SvelteKit's hooks, and what remote functions use",
        source: 'backend/docs/server.md',
      },
      {
        name: 'jobs',
        title: 'Jobs',
        description: 'Background jobs: started, scheduled, tried again, going on after a restart',
        source: 'backend/docs/jobs.md',
      },
      {
        name: 'access',
        title: 'Access',
        description: 'Who may see which pages, and signing in and up',
        source: 'backend/docs/access.md',
      },
      {
        name: 'files',
        title: 'Files',
        description: "Uploads, thumbnails, and images of files for an app's pages",
        source: 'backend/docs/files.md',
      },
      {
        name: 'emails',
        title: 'Emails',
        description: 'Writing, sending and previewing emails',
        source: 'backend/docs/emails.md',
      },
      {
        name: 'markdown',
        title: 'Markdown',
        description: "Rendering markdown with the app's components, and highlighted code",
        source: 'backend/docs/markdown.md',
      },
      {
        name: 'theme',
        title: 'Theme',
        description: "tiny's colors, light and dark, its font and sizes, and highlighted code",
        source: 'backend/docs/theme.md',
      },
      {
        name: 'events',
        title: 'Events',
        description: "Events the server pushes to browsers, and between a browser's tabs",
        source: 'backend/docs/events.md',
      },
      {
        name: 'modules',
        title: 'Server and errors modules',
        description: 'src/tiny/server.ts and errors.ts, and the hooks they export',
        source: 'backend/docs/modules.md',
      },
      {
        name: 'running',
        title: 'Running the app',
        description: 'Where the data is, request logging, the health check, shutting down',
        source: 'backend/docs/running.md',
      },
    ],
  },
  {
    title: 'Packages',
    docs: [
      {
        name: 'tiny-cli',
        title: 'tiny-cli',
        description: 'The tiny command: generators, migrations, types, backups and more',
        source: 'cli/README.md',
      },
      {
        name: 'tiny-vite',
        title: 'tiny-vite',
        description: 'The Vite plugin that embeds the backend into an app, and its options',
        source: 'vite/README.md',
      },
      {
        name: 'tiny-server',
        title: 'tiny-server',
        description: 'The database, migrations, users, files, events and backups',
        source: 'server/README.md',
      },
      {
        name: 'tiny-images',
        title: 'tiny-images',
        description: "A swipeable carousel and a grid for an app's images",
        source: 'images/README.md',
      },
      {
        name: 'tiny-resend',
        title: 'tiny-resend',
        description: "Sends the app's emails with Resend",
        source: 'resend/README.md',
      },
      {
        name: 'tiny-sentry',
        title: 'tiny-sentry',
        description: "Reports the app's errors to Sentry",
        source: 'sentry/README.md',
      },
    ],
  },
];

/** All the docs, without their groups. */
export const docs = groups.flatMap((group) => group.docs);

/** The docs' names. */
export const names = docs.map((doc) => doc.name);
