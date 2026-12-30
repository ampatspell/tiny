// `tiny generate <name>`: everything the CLI adds to an app, from its templates in `cli/templates`. One that needs a
// name asks for it, if it isn't given; the others run at once.
import type { Command, Group } from '../index.js';
import { generatorCommand, type Generator } from './generator.js';
import { bootstrap } from './generators/bootstrap.js';
import { docker } from './generators/docker.js';
import { email } from './generators/email.js';
import { jobs } from './generators/jobs.js';
import { migration } from './generators/migration.js';
import { resend } from './generators/resend.js';
import { resource } from './generators/resource.js';
import { sentry } from './generators/sentry.js';
import { theme } from './generators/theme.js';

/** The generators, by name, in menu order. */
const GENERATORS: Record<string, Generator> = {
  bootstrap,
  docker,
  resend,
  sentry,
  theme,
  migration,
  email,
  message: resource('message', {
    hint: 'an index page that renders a message over a background photo',
    about: [
      'A single resource, the message, the index page that renders it over a background photo, and the admin dashboard',
      'that shows it.',
    ],
    thumbnails: ['400x400'],
  }),
  galleries: resource('galleries', {
    hint: 'photo galleries, each with a public page',
    about: ['A list of photo galleries, each named, with a permalink and its public page.'],
    thumbnails: ['400x400', '1024x1024', '2048x2048'],
    packages: ['@ampatspell/tiny-images'],
  }),
  users: resource('users', {
    hint: 'user accounts and their roles',
    about: ["The app's users in the admin: their emails and roles."],
  }),
  emails: resource('emails', {
    hint: "the app's emails in the admin, each rendered with its sample",
    about: ["The backend's emails resource: the app's emails in the admin, each rendered with its sample."],
  }),
  jobs,
  single: resource('single', {
    hint: 'a single resource: one row, edited in the admin',
    about: [
      'A single resource: one row, edited in the admin. Its query, which inserts the row the first time, its',
      'save command, its editor, with no fields yet, and its page, a placeholder.',
    ],
    placeholder: 'about',
  }),
  list: resource('list', {
    hint: 'a list resource: rows added, edited and deleted in the admin',
    about: [
      "A list resource: rows added, edited and deleted in the admin. Its items' query, for the sidebar, an",
      "item's query, its create, save and delete commands, its editor and its page.",
    ],
    placeholder: 'posts',
    hasItems: true,
  }),
  daily: resource('daily', {
    hint: 'a daily resource: a photo a day, with its public page',
    about: [
      'A list of photos, one a day, each numbered, dated and captioned, with its sidebar item and its public',
      'page, registered as its frontend. Its "Add new" adds the oldest of the last 7 days that has none, at once.',
    ],
    placeholder: 'journal',
    hasItems: true,
    thumbnails: ['400x400', '2048x2048'],
  }),
};

/** `tiny generate <name>`: adds tiny's defaults, a section, a resource, an email or a migration to the app. */
export const generate: Group = {
  hint: "add tiny's defaults (bootstrap), a section, a resource, an email or a migration",
  description: [
    "Adds to the app from the CLI's templates: tiny's defaults (bootstrap), Docker, Resend, Sentry, a theme, a section",
    '(message, galleries, users, emails, jobs), a resource made from a template and named (single, list, daily), an',
    'email or a migration.',
    'One that needs a name asks for it if not given; the others ask nothing, but before overwriting a file (or --overwrite).',
    "After one that adds migrations, migrates and writes the app's tables' types (as `tiny types`).",
    'Last, formats the app with its `format` script, if it has one.',
  ].join('\n'),
  commands: Object.fromEntries(
    Object.entries(GENERATORS).map(([name, generator]): [string, Command] => {
      return [name, generatorCommand(name, generator)];
    }),
  ),
};
