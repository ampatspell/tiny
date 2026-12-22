# @ampatspell/tiny

The package an app installs to embed tiny: its admin UI, what the app's server code and pages import, and the `tiny`
command. This README is the reference for building an app with it.

To add it to an app just made with `sv create`, install it, then run `npx tiny generate bootstrap --overwrite`. In an
app with changes of its own, leave `--overwrite` out: it replaces the files the app already has (see
[cli](https://github.com/ampatspell/tiny/blob/main/cli/README.md#generate-bootstrap)).

- [Server](#server): `createTiny()` and SvelteKit's hooks, what remote functions use, and work that outlives a request.
- [What an app defines](#what-an-app-defines), in `src/tiny`: [resources](#resources) and their [fields](#fields),
  [who may see which pages](#who-may-see-which-pages), [signing in and up](#signing-in-and-up), [uploads](#uploads),
  [thumbnails](#thumbnails), [emails](#emails), [markdown](#markdown), the [server module](#server-module) and its
  hooks, the [errors module](#errors-module), [events](#events) and [types](#types).
- [Tailwind](#tailwind), for the app's pages.
- [Running the app](#running-the-app): where its data is, request logging, its health check, and shutting down.

It is also a SvelteKit app of its own, to work on the admin without an app around it: see
[Development](#development). Apps embed it with the Vite plugin,
[`@ampatspell/tiny/vite`](https://github.com/ampatspell/tiny/blob/main/vite/README.md). It ships uncompiled `.svelte`
files (`svelte-package`), which the app's Vite compiles.

## Routes

| Folder                | Served at  | What it is                                                                                  |
| --------------------- | ---------- | ------------------------------------------------------------------------------------------- |
| `src/routes/_admin/`  | `/_admin`  | The admin UI (`ssr = false`)                                                                |
| `src/routes/_public/` | `/_public` | What anyone may load: uploads (`files`) and their thumbnails, `events` and `health` (below) |

The root `+layout.svelte`, `+error.svelte` and `+page.ts` (a redirect to `/_admin`) belong to the standalone app only.

Route ids are the same standalone and embedded, so the backend links with plain
`resolve('/_admin/(nav)/[resource]', …)` from `$app/paths`. `embedded`, from `@ampatspell/tiny/env`, tells which it is.

## Server

`@ampatspell/tiny/server` sets up the server side and gives remote functions what they need.

### SvelteKit's hooks

`createTiny()` opens the database once, runs pending migrations, and resolves to
`{ handle, handleError, database, files, users, auth, events, startJob }`. An app without its own
`src/hooks.server.ts` gets one from the plugin. An app with its own calls it there:

```ts
// src/hooks.server.ts
import { sequence } from '@sveltejs/kit/hooks';
import { createTiny } from '@ampatspell/tiny/server';

const tiny = await createTiny();

export const handle = sequence(tiny.handle, myHandle);
export const handleError = tiny.handleError;
```

- `handle` puts the `database`, `files`, `users`, `auth` and `events` services on `event.locals`.
- `handleError` logs unknown errors, with their stack, and remote functions' invalid arguments, with the request that
  failed, and gives them to the app's [`onError`](#errors-module). It doesn't log `error()`s or 404s, and leaves the
  client SvelteKit's defaults.

Every call to `createTiny()` resolves to the same services, so server code outside a request can use
`const { database } = await createTiny()`.

The browser's side, `src/hooks.client.ts`, is under [Errors module](#errors-module).

### In remote functions

In a remote function, a `load` or a `+server.ts` handler:

| Function                                               | What it gives                                         |
| ------------------------------------------------------ | ----------------------------------------------------- |
| `getDatabase()`                                        | The database (Kysely), typed with the app's tables    |
| `getFiles()`                                           | The files service: `files.attach(rows, 'fileId')`, …  |
| `getUsers()`                                           | The users service                                     |
| `getAuth()`                                            | The auth service                                      |
| `getEvents()`                                          | The events service: `events.send(userId, type, data)` |
| `assertUser()`, `assertRole(...roles)`, `assertId(id)` | The signed-in user, or an error                       |

```ts
import { query } from '$app/server';
import { assertRole, getDatabase } from '@ampatspell/tiny/server';

export const getGalleries = query(async () => {
  await assertRole('admin');
  return await getDatabase().selectFrom('galleries').selectAll().execute();
});
```

`assertRole('admin', 'editor')` takes any of the roles it's given, and only those: name `admin` too, for admins.
`assertUser()` takes anyone signed in, `visitor`s too, and anyone can sign up as one, unless `roles.ts` has
[`signUp: false`](#signing-in-and-up): what's for some of them takes `assertRole`.

The database's columns are camelCase here, `galleryId`, and snake_case in migrations, `gallery_id` (see
[Database](https://github.com/ampatspell/tiny/blob/main/server/README.md#database)).

A remote function is a public endpoint: anyone can call it, whatever page it's used on, so each starts with an assert,
awaited. One that isn't awaited stops no one, and its rejection, which nothing handles, ends the server. Tiny
checks neither.

### Work that outlives a request

What takes longer than a request should, such as sending an email to each subscriber, a command starts with
`startJob()`, without waiting for it. `getDatabase()` and the others need a request, so the job is given the services:
`{ signal, database, files, users, auth, events }`.

```ts
// src/tiny/resources/posts/sending.ts
import '$app/server';
import { setTimeout } from 'node:timers/promises';
import { sendEmail, startJob, type JobServices } from '@ampatspell/tiny/server';

type Post = { id: string; title: string };

const sending = new Set<string>();

/** Whether a post is being sent now. */
export const isSending = (id: string) => sending.has(id);

const send = async ({ signal, database, events }: JobServices, post: Post) => {
  const { db } = database;
  const deliveries = await db
    .selectFrom('postDeliveries')
    .select(['id', 'email'])
    .where('postId', '=', post.id)
    .where('isSent', '=', 0)
    .execute();

  const setSent = async (id: string, isSent: 0 | 1) => {
    await db.updateTable('postDeliveries').set({ isSent }).where('id', '=', id).execute();
  };

  for (const { id, email } of deliveries) {
    // Before it's sent: if the app stops in between, one email is lost, rather than sent twice
    await setSent(id, 1);
    try {
      await sendEmail({ name: 'post', props: { title: post.title }, to: email });
    } catch (error) {
      await setSent(id, 0);
      throw error;
    }
    events.sendToRole('admin', 'post-delivery', { id: post.id });
    // Rejects at once when the app shuts down, which ends the job
    await setTimeout(150, undefined, { signal });
  }
};

/** Starts sending a post to those it wasn't sent to yet. */
export const startSending = (post: Post) => {
  sending.add(post.id);
  startJob({
    job: async (services) => {
      try {
        await send(services, post);
      } finally {
        sending.delete(post.id);
      }
    },
    error: { message: "Couldn't send a post", context: { postId: post.id } },
  });
};
```

```ts
// In posts.remote.ts
export const sendPost = command(v.string(), async (id) => {
  await assertRole('admin');
  const post = await getPostRow(id);
  // Nothing is awaited between this and starting it, so it can't be started twice
  if (isSending(id)) {
    error(409, 'Not sent', { reason: "It's already being sent" });
  }
  startSending(post);
});
```

- When the app is asked to [shut down](#shutting-down), `signal` aborts, and the database is closed only once the job
  has ended. Hand `signal` to what takes one, as `setTimeout` above, or check `signal.aborted` between steps, and return.
  A job that doesn't holds up shutting down until it ends, or until Docker kills the app, 10 seconds after asking by
  default.
- Keep how far it is in a table, not in memory, so that starting it again goes on from there. Nothing starts it again by
  itself. Once the app is shutting down, a job isn't started.
- What it throws is reported with `error`'s `message` and `context`, as [`captureError`](#errors-module) does, unless
  `signal` has aborted by then: a job stopped part way hasn't failed.
- The command has responded by then, so a query it refreshes shows only the start. Send an [event](#events) as it goes,
  for the page to refresh the query with `useEvent()`.

## What an app defines

An app describes itself to the backend in `src/tiny/`, through these helpers:

| File               | Helper                                                       | What it defines                                                  |
| ------------------ | ------------------------------------------------------------ | ---------------------------------------------------------------- |
| `resources.ts`     | `defineResources()` from `@ampatspell/tiny/resources/define` | What the admin edits                                             |
| `roles.ts`         | `defineRoles()` from `@ampatspell/tiny/roles`                | Roles besides `visitor` and `admin`; who may upload, and sign up |
| `events.ts`        | `defineEvents()` from `@ampatspell/tiny/events/define`       | Events the server pushes, and to whom                            |
| `validate.ts`      | `defineValidate()` from `@ampatspell/tiny/validate`          | Who may see which pages                                          |
| `thumbnails.ts`    | `defineThumbnails()` from `@ampatspell/tiny/thumbnails`      | Thumbnails made of each uploaded image                           |
| `emails.ts`        | `defineEmails()` from `@ampatspell/tiny/emails`              | The app's emails                                                 |
| `markdown.ts`      | `defineMarkdown()` from `@ampatspell/tiny/markdown/define`   | Components markdown can use                                      |
| `server.ts`        | None: a plain module                                         | What the app's server code shares, and its hooks                 |
| `errors.ts`        | None: a plain module                                         | What caught errors are reported with                             |
| `dashboard.svelte` | None: a component                                            | The admin's dashboard, in place of its placeholder               |

The [playground](https://github.com/ampatspell/tiny/tree/main/playground/src/tiny) has an example of each.

### Resources

A resource is a section of the admin: `single` (one record, such as a site's settings) or `list` (many, such as
galleries), made with `list` or `single` from `@ampatspell/tiny/resources/define` and named by its key in
`defineResources`' object, in sidebar order. Each has an icon, remote `query` functions that load it, and an editor: a
`ResourceEditor` subclass, its `edit.model`, that defines its fields and how it saves. A list resource's sidebar is a
`ResourceList` subclass, its `list.model`, from `@ampatspell/tiny/resources/list.svelte`.

```ts
// src/tiny/resources.ts
import { defineResources, list, single } from '@ampatspell/tiny/resources/define';

export default defineResources(() => ({
  message: single({
    icon: TablerBalloon,
    edit: { load: getMessage, model: MessageEdit },
  }),
  galleries: list({
    icon: TablerPhoto,
    list: { load: getGalleriesList, model: GalleriesList },
    edit: { load: getGallery, model: GalleryEdit },
  }),
}));
```

A list's `items` are what its `list.load` returns, and its `defaults` a new item's data, `D` in `ResourceList<I, D>`
being what the resource's editor edits. Its `label` sets what each sidebar row shows for its item, a `label`
and an optional `description`; its `component` renders the row itself, given `{ list, item }`. Its `frontend` is the
resource's public page, for the list's header and for the preview while an item without a `frontend` of its own is
open. Without a `label` or `component`, a row shows the item's `id`.

```ts
export class GalleriesList extends ResourceList<GallerySummary, Gallery> {
  readonly defaults: ResourceDefaults<Gallery> = { name: '', permalink: '', files: [] };

  readonly label = (item: GallerySummary) => {
    return { label: item.name, description: item.permalink };
  };
}

export class DailyList extends ResourceList<DailySummary> {
  readonly component = Item;
  readonly frontend = asAction(resolve('/daily'));
}
```

A list resource's "Add new" button opens its editor in a floater, filled with its list's `defaults`, and creates the
item with the editor's `create`. A list with an `add`, an `Action` whose `action` adds the item and returns its id,
adds it at once instead, without `defaults`, then opens its screen; the button follows the action's `isDisabled` and
`isHidden`. Without `defaults` or `add`, items can't be added.

An editor's or a list's `effect`, if it has one, runs in an `$effect` for as long as the editor or list lives: again
when what it reads changes, its returned function, if any, cleaning up. Such as a list refreshing its items each minute:

```ts
protected readonly effect = () => {
  const interval = setInterval(() => {
    void getUserList().refresh();
  }, 60_000);
  return () => {
    clearInterval(interval);
  };
};
```

An editor is made once for its screen, or its "Add new" floater, and keeps the unsaved edits: what its class fields read
as it's made stays as it was then. What has to follow a change is `$derived`, such as by who is signed in:

```ts
import { useCurrentUser } from '@ampatspell/tiny/auth/utils.svelte';

private readonly account = useCurrentUser();
readonly isAdmin = $derived(this.account.current?.role === 'admin');
```

An editor's `accessories`, an array of components each given `{ editor }` as its `component` is, adds buttons to its
screen's header, in order, before Save.

An editor's `fields` are what it edits: see [Fields](#fields).

`isHidden: true` leaves a resource out of the sidebar; its screens still open by URL.

A resource can be defined in a file of its own and added to the object by its name, `galleries,`:

```ts
// src/tiny/resources/galleries.ts
import { list } from '@ampatspell/tiny/resources/define';

export const galleries = list({ … });
```

See [message](https://github.com/ampatspell/tiny/tree/main/playground/src/tiny/resources/message) in the playground for
a whole resource.

### Fields

An editor's `fields` are what `this.define()` is given a function for, which makes each field with the maker for its type
and the key of the editor's data it edits. TypeScript refuses a key whose data is of another type:

```ts
export class PostEdit extends ResourceEditor<Post, PostValues> {
  readonly fields = this.define(({ string, date, dropdown }) => ({
    name: string('name', { autofocus: this.isNew, validator: notBlank }),
    body: string('body', { type: 'textarea', format: 'markdown' }),
    date: date('date', { validator: notBlank }),
    status: dropdown('status', { items: statuses, identifier: 'value' }),
  }));
}
```

| Field                      | Edits                | Column    | Its own options                                       |
| -------------------------- | -------------------- | --------- | ----------------------------------------------------- |
| `string(key, options?)`    | `string`             | `text`    | `type`, `format`, `rows`, `autofocus`, `autocomplete` |
| `number(key, options?)`    | `number`, an integer | `integer` | `fallback`                                            |
| `boolean(key, options?)`   | `boolean`            | `integer` |                                                       |
| `date(key, options?)`      | `string`             | `text`    |                                                       |
| `color(key, options?)`     | `string`             | `text`    |                                                       |
| `dropdown(key, options)`   | `string`             | `text`    | `items` and `identifier`, both required               |
| `file(key, options)`       | `UniversalFile`      | `text`    | `variant`, required; `accept`, `isRequired`           |
| `array(key, cb, options?)` | An array of objects  | A table   |                                                       |

There's none for a number with decimals: use a `string` with a validator.

Every field takes `label` (its key, as a sentence, without one) and `description`, shown with it. All but `array` also
take:

- `validator`: what its value has to be, see [below](#validators). The editor doesn't save while one fails;
- `didUpdate({ field, before, after })`: called once it's edited, such as to make a permalink of a name,
  `this.fields.record.permalink.update(slug(after, { replacement: '-' }))`;
- `willUpdate`: the same, called before.

What each is:

- `string`: a line of text; a `textarea`, of `rows` lines (6); or a `password`. `format` is how its text is written:
  `plain`, the default, or `markdown`, whose header has a Format button, which formats it as `formatMarkdown` does, and a
  Preview, which renders it with the app's [markdown](#markdown) components in place of the input until Edit. A
  `password` takes no `format`. `autofocus` is for the first field of a new item, `autofocus: this.isNew`.
- `number`: left blank, it becomes its `fallback`, 0 without one.
- `boolean`: a checkbox. SQLite has no booleans: see [below](#booleans) for storing one.
- `date`: a day, such as `2026-12-16`, or `''` once cleared.
- `dropdown`: one of `items`, an array of `{ label, … }`, whose `identifier` key is the value: with
  `identifier: 'value'`, the item `{ value: 'draft', label: 'Draft' }` is stored as `draft`. It may not be blank, unless
  given a `validator` that isn't required: then it has a blank item too, which stores `''`.
- `file`: a file picked or dropped, `accept` listing its MIME types (`images` from `@ampatspell/tiny/utils/utils` for
  images), previewed as the [thumbnail](#thumbnails) `variant`. See [below](#files).
- `array`: rows of a table of their own, each with fields. See [below](#arrays).

The resource's `page.svelte` renders them, each with its label and error, one below another, or a few in a row. An
error that doesn't fit beside its label is cut off, with all of it in a tooltip:

```svelte
<script lang="ts">
  import Form from '@ampatspell/tiny/form/form.svelte';
  import Content from '@ampatspell/tiny/form/content/content.svelte';
  import Fields from '@ampatspell/tiny/form/content/fields.svelte';
  import type { PostEdit } from './posts.svelte';

  let { editor }: { editor: PostEdit } = $props();
  let record = $derived(editor.fields.record);
  let details = $derived([record.date, record.status]);
</script>

<Form>
  <Content>
    <Fields field={record.name} />
    <Fields fields={details} />
    <Fields field={record.body} />
  </Content>
</Form>
```

The editor's `create` and `save` send `this.fields.serialized` to remote functions: all the values in `all`, for a new
item, or those that changed in `dirty`, `undefined` if none did. A field has its `value`, `isDirty`, `isValid` and
`error`, and `update(value)` sets it.

```ts
protected readonly create = async () => {
  return await createPost(this.fields.serialized.all);
};

protected readonly save = async (id: string) => {
  const dirty = this.fields.serialized.dirty;
  if (dirty) {
    await savePost({ ...dirty, id });
  }
};
```

#### Options that follow state

When reactive state that `this.define()`'s function reads changes, it makes the fields again, without their unsaved
edits. Give an option that follows such state as a `getter()`, which changes only the option:

```ts
import { getter } from '@ampatspell/tiny/utils/options.svelte';

readonly fields = this.define(({ string }) => ({
  name: string('name', { description: getter(() => (this.isAdmin ? undefined : 'Ask an admin to change it')) }),
}));
```

A query that an editor, or any other class, reads the `current` of has to be held in a field of its own, such as one
that fills a dropdown:

```ts
export class PostEdit extends ResourceEditor<Post> {
  private readonly query = getAuthors();
  private readonly authors = $derived(this.query.current ?? []);

  readonly fields = this.define(({ dropdown }) => ({
    authorId: dropdown('authorId', { items: getter(() => this.authors), identifier: 'id' }),
  }));
}
```

With `$derived(getAuthors().current ?? [])` nothing holds it: if the browser collects garbage before the result arrives,
SvelteKit drops the query, and the dropdown stays empty. One that's awaited, as in a component, is kept.

#### Booleans

SQLite stores a boolean as 0 or 1, in a column that's a `number` in the generated types, and refuses `true` and `false`.
Add it as an `integer`:

```ts
await db.schema
  .alterTable('posts')
  .addColumn('is_public', 'integer', (column) => column.notNull().defaultTo(0))
  .execute();
```

Then convert it in the remote functions: to a boolean in the query that the editor loads, and back in the schemas of the
create and save commands, so that what they validate can be stored as it is:

```ts
export const getPost = query(v.string(), async (id) => {
  …
  return { ...post, isPublic: Boolean(post.isPublic) };
});

export const savePost = command(
  v.object({
    id: v.string(),
    isPublic: v.optional(v.pipe(v.boolean(), v.transform(Number))),
  }),
  …
);
```

#### Why a save failed

When `create`, `save` or `destroy` throws, the editor stays as it is, and says why in its header, or in "Add new", above
the fields. Of an `error()` from a remote function it shows the `reason`, if it has one, else the `message`:

```ts
error(409, 'Not deleted', { reason: 'A post with comments has to stay.' });
```

Any other error, such as being offline or a bug, shows as "Something went wrong". One thrown in the browser also goes to
[`onError`](#errors-module), as the server's own do.

To show one beside the field it's about, `knownErrors` returns which field that is, by its key, and `create` and `save`
call the remote function in `this.withKnownErrors()`. Returning nothing leaves the error where it was:

```ts
import { ErrorCode, isErrorCode } from '@ampatspell/tiny/errors';
import type { KnownErrors } from '@ampatspell/tiny/fields/models/errors';

protected readonly knownErrors: KnownErrors<UserEdit> = (error) => {
  if (isErrorCode(error, ErrorCode.emailTaken)) {
    return { field: 'email' };
  }
};

protected readonly save = async (id: string) => {
  const { email } = this.fields.serialized.all;
  await this.withKnownErrors(() => saveUser({ id, email }));
};
```

`KnownErrors` takes the editor's own class, and checks the key. The field shows the error's own text, unless it's given
a `message` too. `withKnownErrors()` still throws, so what comes after it doesn't run. The error goes once the field's
value changes, or the next save is done. A call with errors of its own gives them to `this.withErrors()` instead:

```ts
await this.withErrors(
  () => saveUser({ id, email }),
  (error) => {
    if (isErrorCode(error, ErrorCode.emailTaken)) {
      return { field: 'email', message: 'Try another' };
    }
  },
);
```

A `code` can be one of the app's own. For a value that has to be unique, give its column a unique index in the
migration, and turn what the database throws into an error the editor knows, with `isUniqueViolation()` from
`@ampatspell/tiny/server`:

```ts
try {
  await getDatabase().insertInto('posts').values(values).execute();
} catch (err) {
  if (isUniqueViolation(err)) {
    error(409, 'Permalink is already used', { code: 'permalink-taken' });
  }
  throw err;
}
```

[galleries](https://github.com/ampatspell/tiny/tree/main/cli/templates/galleries) do so with their permalink.

#### Validators

From `@ampatspell/tiny/fields/models/validator.svelte`: `notBlank`, `optionalPermalink` (`a-z`, `0-9` and `-`, or blank),
`requiredEmail`, `requiredPassword` and `optionalPassword` for a new password (4 to 250 characters, with no whitespace
at either end), and `currentPassword` for one to sign in with. `valibot()` makes one of a
[valibot](https://valibot.dev) schema, `isRequired` marking the field as one to fill in:

```ts
const url = valibot({ isRequired: true, schema: v.pipe(v.string(), v.url('Should be a URL')) });
```

They're for whoever edits. The remote function that stores the values has a schema of its own, as anyone can call it.

#### Files

The column is the file's id, `file_id`. The query adds the stored file to each row as `file`, `undefined` without one,
with `await getFiles().attach(rows, 'fileId')` from `@ampatspell/tiny/server`. The editor's `transform` makes it what
the field edits, and `save` uploads the one picked, then stores its id. A file field's serialized value is `{ file }`,
without one if the file was removed:

```ts
import { files } from '@ampatspell/tiny/files.svelte';

const transform = (data: ResourceEditorData<Post>) => {
  return { ...data, file: files.asUniversal(data.file) };
};

type PostValues = ReturnType<typeof transform>;

export class PostEdit extends ResourceEditor<Post, PostValues> {
  protected readonly transform = transform;

  readonly fields = this.define(({ file }) => ({
    file: file('file', { accept: images, variant: '400x400' }),
  }));

  protected readonly save = async (id: string) => {
    const dirty = this.fields.serialized.dirty;
    if (dirty) {
      const { file, ...rest } = dirty;
      if (file) {
        const stored = file.file && (await files.upload(file.file));
        await savePost({ ...rest, id, fileId: stored?.id ?? null });
      } else {
        await savePost({ ...rest, id });
      }
    }
  };
}
```

#### Arrays

An `array` edits rows, each with an `id`, with the fields its function defines, as `this.define()`'s does:

```ts
readonly fields = this.define(({ string, array }) => ({
  name: string('name'),
  links: array('links', ({ string, number }) => ({
    title: string('title', { validator: notBlank }),
    position: number('position'),
  })),
}));
```

Leave it out of a new item's fields (`this.isNew`): its rows are stored with the item's id, which it doesn't have yet.

The field has its `items`, each with its fields as `record`, and `delete()`, `restore()`, `isNew` and `isDeleted`; and
`add(data)`, `reorder(items)`, `clear()` and `restore()`. Nothing renders one but for files: a grid of photos, added,
named and reordered, is the `FilesGrid` that
[galleries](https://github.com/ampatspell/tiny/tree/main/cli/templates/galleries) uses. For other rows, render each
item's `record` in `page.svelte`, with buttons for the rest.

Its `serialized.dirty` is a list of changes, rows added, updated and deleted. `arrayChanges()` from
`@ampatspell/tiny/server` is their schema, given a row's own, and `handleArrayChanges()` hands each to what stores it.
Do it in a transaction: if one fails, the next save sends them all again, and the rows added before it would be added
twice.

```ts
export const savePost = command(
  v.object({
    id: v.string(),
    name: v.optional(v.string()),
    links: v.optional(arrayChanges({ title: v.string(), position: v.number() })),
  }),
  async ({ id, links, ...changes }) => {
    await assertRole('admin');
    await getDatabase()
      .transaction()
      .execute(async (db) => {
        if (hasKeys(changes)) {
          await db.updateTable('posts').set(changes).where('id', '=', id).execute();
        }
        await handleArrayChanges(links, {
          added: async (link) => {
            await db
              .insertInto('postLinks')
              .values({ ...link, id: createId(), postId: id })
              .execute();
          },
          updated: async (linkId, updates) => {
            await db.updateTable('postLinks').set(updates).where('id', '=', linkId).where('postId', '=', id).execute();
          },
          deleted: async (linkId) => {
            await db.deleteFrom('postLinks').where('id', '=', linkId).where('postId', '=', id).execute();
          },
        });
      });
    void getPost(id).refresh();
  },
);
```

An `error()` that `added`, `updated` or `deleted` throws gets the change's `index`, which tells the editor the row, new
ones too. Throw one there as anywhere else, `error(409, 'Title is already used', { code: 'link-title-taken' })`, and
[`knownErrors`](#why-a-save-failed) finds its row with the field's `itemForChange()`:

```ts
protected readonly knownErrors: KnownErrors<PostEdit> = (error) => {
  const { links } = this.fields.record;
  if (isErrorCode(error, 'link-title-taken')) {
    return { field: links.itemForChange(error.body.index)?.record.title };
  }
  if (isErrorCode(error, 'link-used')) {
    return { item: links.itemForChange(error.body.index) };
  }
};
```

A row's field shows its own error. One about the row as a whole, an `{ item }`, is the item's `rejection`, and one about
all of them, `{ field: 'links' }`, the array's. `FilesGrid` shows both, a photo's while it's selected. For other rows,
`page.svelte` shows them with a `Rejection`, from `@ampatspell/tiny/form/content/rejection.svelte`, which is nothing
without one:

```svelte
<Form>
  <Content>
    {#each links.items as item (item)}
      <Rejection model={item} />
      <Fields field={item.record.title} />
    {/each}
    <Rejection model={links} />
  </Content>
</Form>
```

### Who may see which pages

`validate.ts` is a tree of paths and the roles that may see them, each path relative to the one it's in. Without it,
`/_admin` is for admins, and the app's own pages are for anyone:

```ts
// src/tiny/validate.ts
import { defineValidate } from '@ampatspell/tiny/validate';

export default defineValidate(({ path }) => {
  path('/_admin', { roles: ['admin'] }, () => {
    path('message', { roles: ['editor'] });
  });
});
```

The deepest path a page is under decides. Pages under none are for anyone, as are those of a path with
`roles: 'anyone'`.

A path inside another adds to its roles: `message` is for admins and editors. It can't take any away, so to keep a page
from some who may see the rest, give it a `path()` of its own, beside the other. Here editors see all of the admin but
its users:

```ts
export default defineValidate(({ path }) => {
  path('/_admin', { roles: ['admin', 'editor'] });
  path('/_admin/users', { roles: ['admin'] });
});
```

It guards pages, not the remote functions they call: those need an [assert](#in-remote-functions) of their own.

### Signing in and up

The admin, and each page `validate.ts` keeps for some, shows a sign-in form to whoever isn't signed in. It also offers to
sign up, as a `visitor`. `signUp: false` in `roles.ts` closes that, for an app whose admins add its users:

```ts
// src/tiny/roles.ts
export default defineRoles(['editor'], { signUp: false });
```

The app's first user signs up either way, and becomes an admin: do that as soon as it's deployed, before someone else
does.

Signing out ends that session, and a new password ends all of the user's. To keep whoever changes their own signed in,
give `updateUser` their session:

```ts
const verified = await getVerifiedToken();
await getUsers().updateUser(id, { password }, { keepSession: verified?.sessionId });
```

Too many attempts to sign in or up have to
[wait](https://github.com/ampatspell/tiny/blob/main/server/README.md#users-and-auth), by the client's address among
others. Behind a proxy, that's the proxy's, the same for everyone, unless adapter-node's `ADDRESS_HEADER` names the
header the client's is in, such as `x-forwarded-for`, which the `Dockerfile` from `tiny generate docker` does. Set it
only behind a proxy that sets the header itself: otherwise anyone could make theirs up.

No one checks that an email is its user's. An `onSignedUp` that sends an email sends it to whatever address was given.

### Uploads

`files.upload(file)` from `@ampatspell/tiny/files.svelte`, which the editors' file fields are saved with, sends the file
to `/_public/files`. Only signed-in users may upload, and by default not `visitor`s, as anyone can sign up as one: a 401
for no one signed in, a 403 for another role. `uploads` in `roles.ts` names the roles that may instead, besides `admin`,
which always may:

```ts
// src/tiny/roles.ts
export default defineRoles(['editor', 'member'], { uploads: ['visitor', 'editor'] });
```

Anyone may load a file that's uploaded, by its id. For uploads by anyone, such as with a public form, write a remote
function that checks what it's given, and stores it with `getFiles().saveFile(file)`.

### Thumbnails

`inside(width, height)` fits an image inside `width` × `height` as WebP, never enlarged. A thumbnail is made when an
image is uploaded, or, wrapped in `lazy()`, when it's first read: its variant has its planned content type and
dimensions from the upload on (a pixel off, at times, until it's made), and a `size` of `null` until it's made. Keep
`preview`'s thumbnail eager, and make the large ones few pages show lazy:

```ts
// src/tiny/thumbnails.ts
export default defineThumbnails({
  types: {
    '400x400': inside(400, 400),
    '2048x2048': lazy(inside(2048, 2048)),
  },
  preview: '400x400',
});
```

### Images of files

`files.asImages` makes images of rows with an `id` and a `file`, as `getFiles().attach` returns them, each with the sizes
it's available in: what the carousel and the grid of
[`@ampatspell/tiny-images`](https://github.com/ampatspell/tiny/blob/main/images/README.md) show.

```ts
import { files } from '@ampatspell/tiny/files.svelte';

let images = $derived.by(() => {
  return files.asImages(gallery.files, {
    thumbnails: ['400x400', '1024x1024', '2048x2048'],
    alt: (row) => row.name,
  });
});
```

- `thumbnails` are the names of the [thumbnails](#thumbnails) to use: ones that show the same, not a cropped one beside a
  whole one. A row whose file has none of them is left out.
- `alt` is what a row's image shows, for screen readers.
- Each image has its `id`, `alt`, `sources`, the `{ url, width, height }` of each thumbnail, narrowest first, and the
  `row` it's of: `images[index]?.row.name` is the name of the one that's shown.

The public page of [galleries](https://github.com/ampatspell/tiny/tree/main/cli/templates/galleries) is made so.

### Emails

An email is a Svelte component in `src/tiny/emails`, such as `welcome.svelte`, with its props. It renders its subject
as a `<title>` in `<svelte:head>`, and styles itself with `<style lang="scss">`. Tiny's Vite plugin compiles each
component in `src/tiny/emails` with `css="injected"`, so `render()` gives its styles, for them to be inlined; one an
email imports from elsewhere renders without its styles. Their SCSS is compiled by `vitePreprocess()` in the Vite
config's `sveltekit({ preprocess })`, which bootstrap adds. An email's HTML has only its components' styles: none of
tiny's or the app's global CSS.

Email clients don't support custom properties, but `renderEmail` resolves them as it inlines the styles: one declared
on an element is used by it and those inside it, and left out of the HTML. `tiny generate bootstrap` copies the
CLI's `layout.svelte`, which takes the `subject`, frames the content, and declares the emails' colors and fonts
(`--color`, `--accent-color`, …) on its outermost element.

```svelte
<!-- src/tiny/emails/welcome.svelte -->
<script lang="ts">
  import Layout from './layout.svelte';

  let { name, url }: { name: string; url: string } = $props();
</script>

<Layout subject="Welcome, {name}">
  <h1 class="title">Hi {name}</h1>
  <a href={url}>Sign in</a>
</Layout>

<style lang="scss">
  .title {
    color: var(--accent-color);
  }
</style>
```

The app's emails are the default export of `src/tiny/emails.ts`: each defined with `email()`, named by its key, with
its `component` and a `sample`, demo props checked against the component's, for showing the email without sending it.

```ts
// src/tiny/emails.ts
import { defineEmails, email } from '@ampatspell/tiny/emails';
import Welcome from './emails/welcome.svelte';

export default defineEmails(() => ({
  welcome: email({
    component: Welcome,
    sample: { name: 'Zeeba', url: 'https://example.com' },
  }),
}));
```

`sendEmail({ name, props, to })` from `@ampatspell/tiny/server` renders the app's email by its name, its props checked
against its component's, and hands `{ to, subject, html, text }` to `deliverEmail`, exported from `src/tiny/server.ts`
(see [Hooks](#hooks)), and rejects if that throws. Without a `deliverEmail`, it logs the email in dev, and rejects in
production.

```ts
import { sendEmail } from '@ampatspell/tiny/server';

await sendEmail({ name: 'welcome', props: { name, url }, to: user.email });
```

`to` takes several addresses, for one email that they all get, and all see who else did. To send to people who don't
know each other, such as subscribers, call `sendEmail()` once for each: none sees the others' addresses, and each can
have props of their own, such as a link to unsubscribe. Pause between them, as a service limits how many it takes a
second, and do it [after the request](#work-that-outlives-a-request).

Nothing is ever sent to an address at `example.com`, such as a user added to try the app with: it's logged instead, in
dev with what it says, and `deliverEmail` is only given the other addresses, if there are any.

`deliverWithResend({ apiKey, from })`, from its own package,
[`@ampatspell/tiny-resend`](https://github.com/ampatspell/tiny/blob/main/resend/README.md), is a `deliverEmail` that
sends with [Resend](https://resend.com): `tiny generate resend` installs it, and adds it to `server.ts`, with
`RESEND_API_KEY` and `EMAIL_FROM` (such as `App <hello@example.com>`), environment variables it declares in
`src/env.ts`. Without either it is `undefined`, so emails are logged in dev.

```ts
// src/tiny/server.ts
import { EMAIL_FROM, RESEND_API_KEY } from '$app/env/private';
import { deliverWithResend } from '@ampatspell/tiny-resend';

export const deliverEmail = deliverWithResend({ apiKey: RESEND_API_KEY, from: EMAIL_FROM });
```

To see them in the admin, add the emails resource to `src/tiny/resources.ts`: a list of the app's emails, each shown
rendered with its `sample`. It takes the resource's options (`label`, `icon`, `isHidden`) too, and its
name in the admin's URLs is its key. In dev, an edited email shows at once. Its mail button sends the email, with its
sample, to the signed-in admin with `sendEmail()`, and tells where it went, or why it didn't.

```ts
import { emails } from '@ampatspell/tiny/resources/defined/emails/emails';

export default defineResources(() => ({
  // …
  emails: emails(),
}));
```

To render one without sending it, `renderEmail(component, props)` from `@ampatspell/tiny/server` resolves to
`{ subject, html, text }`: the `<title>`'s text, the HTML with its CSS inlined and its custom properties resolved (by
[juice](https://github.com/Automattic/juice)), and the body as plain text (by
[html-to-text](https://github.com/html-to-text/node-html-to-text)). `emails` from `@ampatspell/tiny/server` has the
app's, typed with their props once `src/tiny/tiny.d.ts` registers them:

```ts
import { emails, renderEmail } from '@ampatspell/tiny/server';

const { subject, html, text } = await renderEmail(emails.welcome.component, { name, url });
```

### Markdown

`markdown/markdown.svelte` renders markdown, `<Markdown {source} />`, in which a tag renders one of the app's
components: `<Goose name="Zeeba" />`, or with content, `<Goose>a *honk*</Goose>`, which the component gets as its
`children`, rendered markdown. A component alone on its line renders as a block; with markdown around it in a line, in
its paragraph, as written, with no whitespace of its own. Content between blank lines is markdown's blocks:

```md
Inline: <Goose name="Zeeba" />, then a comma.

<Note kind="warning">

A block, with _markdown_ and a list:

- one

</Note>
```

Besides CommonMark, it has GitHub's `~~strikethrough~~`, with two tildes only, so `~5 to ~10` stays as written. Tags are
parsed as MDX's JSX ([micromark-extension-mdx-jsx](https://github.com/micromark/micromark-extension-mdx-jsx)), without
its expressions or imports: attributes are text, `name="value"`, or `true` without one (`<Goose loud />`). There's no
HTML: `<div>` is a tag like any other, and a `<` followed by a letter that isn't one is escaped, `\<`. A tag the app
doesn't define, or attributes its schema won't take, render as an error in their place; markdown that doesn't parse,
such as a tag left open or a link written `<https://…>`, renders its error instead.

Markdown by someone you don't trust is safe to render: a link's URL has to be relative, `http:`, `https:`, `mailto:` or
`tel:`, and an image's relative, `http:`, `https:` or `data:`. Any other, such as `javascript:`, is left out, and the
link's text stays. That's for markdown's own links and images: a component that takes a URL has to check it, in its
`schema`.

The components are the default export of `src/tiny/markdown.ts`: each defined with `component()`, named by its key,
with a valibot `schema` that checks its attributes and gives its props, checked against the component's. Without a
schema, the attributes are its props as they are.

```ts
// src/tiny/markdown.ts
import { component, defineMarkdown } from '@ampatspell/tiny/markdown/define';
import * as v from 'valibot';
import Goose from './markdown/goose.svelte';

export default defineMarkdown(() => ({
  Goose: component({
    component: Goose,
    schema: v.object({ name: v.optional(v.string()), loud: v.optional(v.literal(true)) }),
  }),
}));
```

It renders in a `.markdown` element. The admin's previews style it with `@ampatspell/tiny/markdown/markdown.scss`'s
rules: spacing between blocks, headings, lists, quotes, code and rules, none above the first block or below the last.
In the admin it renders in `.tiny-markdown` instead, so the app's pages get none of the admin's styles, and the admin
none of the app's `.markdown` rules, even with them loaded by the root layout, which wraps the admin too. An app's own
styles can use the file, and change its custom properties or its rules after it:

```scss
// src/lib/markdown.scss
@use '@ampatspell/tiny/markdown/markdown.scss';

.markdown {
  // Also --markdown-line-height, -list-line-height, -faded-color, -border-color, -code-background, -code-font-family
  --markdown-spacing: 1em;
  h1 {
    font-family: 'Raleway', sans-serif;
  }
}
```

Its rules are `.markdown <element>`, so an app's rule with the same selector wins as it comes later; one written
`.markdown :where(…)` loses.

The parser loads on first use (`loadMarkdown()` from `@ampatspell/tiny/markdown/parse`), in the browser in a chunk of
its own; then `markdown.svelte` parses as `source` changes, as typed. To keep the parser out of a page's browser code,
parse on the server, in a remote function, and render the tree with `markdown/tree.svelte`:

```ts
import { loadMarkdown } from '@ampatspell/tiny/markdown/parse';

const { parse } = await loadMarkdown();
const { tree, error } = parse(source); // <Tree {tree} />
```

`formatMarkdown(source)` from `@ampatspell/tiny/markdown/format` resolves to the markdown formatted by
[Prettier](https://prettier.io): its headings, lists, emphasis and spacing, as Prettier writes them, such as for a
Format button by an editor. Prettier reads tags as raw HTML, so it leaves them as written, and the text in a component
without blank lines inside it too. It loads on first use, in the browser in a chunk of its own.

### Server module

`src/tiny/server.ts` is a plain module, for what the app's server code shares, such as an API client with its key.
`server` from `@ampatspell/tiny/server` is all its exports, typed with them once `src/tiny/tiny.d.ts` registers it,
or `{}` if the app has none. Only server code may import it: the Vite plugin fails the load if the browser's code
does, so it may hold secrets.

```ts
// src/tiny/server.ts
import { env } from '$env/dynamic/private';
import { createClient } from 'some-api';

export const api = createClient(env.API_KEY);
```

```ts
import { server } from '@ampatspell/tiny/server';

await server.api.fetch(…);
```

#### Hooks

The backend calls the hooks `src/tiny/server.ts` exports, by name, as SvelteKit calls `hooks.server.ts`'s:

| Export         | Type           | When                                              |
| -------------- | -------------- | ------------------------------------------------- |
| `onSignedUp`   | `OnSignedUp`   | A user has signed up themselves, and is signed in |
| `deliverEmail` | `DeliverEmail` | `sendEmail()` has rendered an email               |

Their types are exported from `@ampatspell/tiny/server`, to type them with, as below. They are:

```ts
type OnSignedUp = (signedUp: {
  user: User; // who signed up, signed in: `id`, `email`, `fullName`, `role`, …
  event: RequestEvent; // SvelteKit's, of the request they signed up with: its `url` for links back to the app
}) => void | Promise<void>;

type DeliverEmail = (email: {
  to: string | string[]; // who it's to, as `sendEmail()` was given, less any address at `example.com`
  subject: string;
  html: string; // with its CSS inlined
  text: string;
}) => void | Promise<void>;
```

An export that's `undefined`, such as `deliverWithResend()`'s without its settings, is as if there were none. One that's
neither, such as `export const onSignedUp = {}`, stops `createTiny()`, so the app doesn't start. Typing it, as
`onSignedUp` below, has the type check catch it first.

Signing up waits for `onSignedUp`. If it throws, the error is logged and the user is signed up anyway. Users an admin
adds don't call it.

The backend loads `server.ts`, and `server.ts` imports the backend: it uses what it imports from
`@ampatspell/tiny/server` inside its functions, never at its top level, where it may not be there yet.
`@ampatspell/tiny-resend` doesn't import the backend, so its `deliverWithResend()` can be called there.

```ts
// src/tiny/server.ts
import '$app/server';
import { sendEmail, type OnSignedUp } from '@ampatspell/tiny/server';

export const onSignedUp: OnSignedUp = async ({ user, event }) => {
  const url = new URL('/_admin', event.url).href;
  await sendEmail({ name: 'welcome', props: { name: user.email, url }, to: user.email });
};
```

### Errors module

`src/tiny/errors.ts` is what the app reports the errors it catches with. The backend loads it on the server and in the
browser both, so it may not hold secrets, and calls the hook it exports:

| Export    | Type      | When                                |
| --------- | --------- | ----------------------------------- |
| `onError` | `OnError` | An error has been caught and logged |

`OnError` is exported from `@ampatspell/tiny/server` and `@ampatspell/tiny/client` both, and is:

```ts
type OnError = (caught: {
  message: string; // what failed, as logged after `[tiny]`: `GET /posts failed`
  error: unknown; // what was thrown
  context?: Record<string, string>; // what it failed for, such as `{ request }` or `{ fileId }`
}) => void | Promise<void>;
```

An `onError` that's `undefined`, such as `reportToSentry()`'s without a `dsn`, is as if there were none: errors are only
logged. One that's neither stops `createTiny()`, so the app doesn't start. Typing it as `OnError` has the type check
catch it first.

It is given the errors tiny catches and carries on from, once they're logged, to report them, such as to Sentry:

- on the server, a request's unknown error, or a remote function's invalid arguments (`handleError` from
  `createTiny()`), an `onSignedUp` that threw, a test email that couldn't be sent, and the files and users services'
  own, such as a thumbnail that couldn't be made, or deleting unused files failing in the background, and what an
  app's [job](#work-that-outlives-a-request) throws;
- in the browser, a page's unknown error (`handleError` from `@ampatspell/tiny/client`), and the events' own, such as a
  listener that threw.

Nothing waits for it, and if it throws or rejects, that is only logged.

`reportToSentry({ dsn })`, from its own package,
[`@ampatspell/tiny-sentry`](https://github.com/ampatspell/tiny/blob/main/sentry/README.md), is an `onError` that reports
to Sentry, or rustrak, with Sentry's Node SDK on the server and its browser SDK in the browser; `undefined` without a
`dsn`. It doesn't import the backend, so it can be called at `errors.ts`'s top level.

```ts
// src/tiny/errors.ts
import { SENTRY_DSN } from '$app/env/public';
import { reportToSentry } from '@ampatspell/tiny-sentry';

export const onError = reportToSentry({ dsn: SENTRY_DSN });
```

The app's own code reports the errors it catches the same way, with `captureError`, from `@ampatspell/tiny/server` on
the server and `@ampatspell/tiny/client` in the browser:

```ts
import { captureError } from '@ampatspell/tiny/server';

try {
  await fetchBackground();
} catch (error) {
  captureError({ message: "Couldn't load the background", error, context: { url } });
}
```

An app without `src/hooks.client.ts` gets one from the plugin. An app with its own exports the backend's
`handleError`, or calls it from its own:

```ts
// src/hooks.client.ts
export { handleError } from '@ampatspell/tiny/client';
```

The client `handleError` logs unknown errors with the page that failed to load, and gives them to `onError`. It doesn't
log `error()`s or 404s, and leaves the page SvelteKit's defaults.

### Events

The server pushes events to the app's browsers as Server-Sent Events, from `/_public/events`.

The app's events are typed in `src/tiny/events.ts`, which also says who connects: signed-in users only, or anonymous
visitors too, who get `broadcast` events only:

```ts
// src/tiny/events.ts
import { defineEvents } from '@ampatspell/tiny/events/define';

export default defineEvents<{ 'order-paid': { id: string } }>({ anonymous: true });
```

`getEvents()` sends them:

```ts
import { getEvents } from '@ampatspell/tiny/server';

getEvents().send(user.id, 'order-paid', { id }); // to each tab of that user
getEvents().sendToRole('admin', 'order-paid', { id }); // to everyone with that role
getEvents().broadcast('order-paid', { id }); // to everyone connected
```

A [job](#work-that-outlives-a-request) is given `events`; elsewhere outside a request, `(await createTiny()).events`. A
component listens with `useEvent()` from `@ampatspell/tiny/events/events.svelte`, in an `$effect` of its own, until it
is destroyed; so does a resource list's or editor's `effect`, until the list or editor is gone:

```svelte
<script lang="ts">
  import { useEvent } from '@ampatspell/tiny/events/events.svelte';

  useEvent('order-paid', ({ id }) => {
    // …
  });
</script>
```

tiny's own events:

| Event              | Sent to                     | What the browser does                                                    |
| ------------------ | --------------------------- | ------------------------------------------------------------------------ |
| `user-did-change`  | The user changed or deleted | Refreshes who is signed in                                               |
| `did-save`         | Everyone                    | Refreshes the page (`refreshAll()`), but in the saver's tab              |
| `user-did-sign-up` | Admins                      | Nothing: for the app to listen for, such as to refresh its list of users |

An editor's save sends `did-save` through the `didSave` command, so other devices refresh too, not only other tabs.

To reach only this browser's tabs, such as the app's pages open beside `/_admin`, `useEvents().emit()` sends an event
over the `tiny` `BroadcastChannel` instead of the server: no other browser or device gets it. The tab that emits gets it
too, and listeners can't tell it from one the server sent. It needs no connection, so it reaches anonymous visitors
even without `anonymous: true`:

```ts
import { useEvents } from '@ampatspell/tiny/events/events.svelte';

useEvents().emit('order-paid', { id }); // to this browser's tabs only
```

Such as a live preview: a field's `didUpdate`, called with `{ field, before, after }` each time its value changes, emits
it, and the app's page open in another tab shows it before it is saved. A rollback changes the value too, so the page
follows it back; once saved, `did-save` refreshes it.

```ts
// src/tiny/events.ts
export default defineEvents<{ 'did-update-field': { key: 'message:label'; value: string } }>();

// The editor
readonly fields = this.define(({ string }) => ({
  label: string('label', {
    didUpdate: ({ after }) => {
      useEvents().emit('did-update-field', { key: 'message:label', value: after });
    },
  }),
}));
```

```svelte
<!-- The app's page -->
<script lang="ts">
  let message = $derived(await getMessage());
  let label = $derived(message.label);

  useEvent('did-update-field', ({ key, value }) => {
    if (key === 'message:label') {
      label = value;
    }
  });
</script>
```

One tab connects for all of the browser's tabs: the tabs take turns holding the `tiny-events` lock
(`navigator.locks`), and the one holding it passes each event on to the others over the `tiny` `BroadcastChannel`. So
many tabs don't use up HTTP/1.1's six connections to a host. When it closes, another tab takes over. Without
`navigator.locks`, on plain HTTP but `localhost`, each tab connects on its own.

The connection is made for whoever is signed in when it opens. When that changes (signing in or out, or another role)
the tab connects again; when a user is changed or deleted, the server sends them `user-did-change` and closes
their connections, so they connect again as they are now.

The connections are kept in one Node process (see the
[server](https://github.com/ampatspell/tiny/blob/main/server/README.md#events)); behind nginx, the route sets
`x-accel-buffering: no` so events aren't held back.

### Types

`tiny generate bootstrap` copies the app's `src/tiny/tiny.d.ts`, which fills in `Tiny.Register` with the app's tables,
roles, thumbnails, emails, server module and events. From it, `getDatabase()` is typed with the app's tables,
`Tiny.Role` lists its roles, `Tiny.Thumbnail` its thumbnails, `Tiny.Emails` its emails, with their props, `Tiny.Server`
its server module's exports, and `Tiny.Events` its events, with their data, and tiny's.

The server's tables' types are re-exported as `@ampatspell/tiny/database`.

## Tailwind

An app's pages can use [Tailwind](https://tailwindcss.com) 4, set up with its Vite plugin, once it replaces
`@ampatspell/tiny/reset.scss`, which `tiny generate bootstrap` imports in `src/routes/+layout.svelte`. Tailwind's classes
are in a cascade layer and the reset isn't, so with both, the reset wins: `mt-4` or `mx-auto` does nothing, nor does
`hidden` on a link or an image, or `font-bold` on a button. Import Tailwind's stylesheet in its place, which has a reset
of its own:

```ts
import '../app.css'; // @import 'tailwindcss';
import '#lib/global.scss';
import '#lib/markdown.scss';
```

- Tailwind's reset takes the bullets and numbers off lists, except for markdown's.
- tiny's reset also makes `body` a column as high as the window. A page that counts on that needs it in the app's styles.
- What `global.scss` sets, such as `body`'s font, wins over a Tailwind class on the same element.

The admin looks the same with Tailwind in the app, as its own reset keeps it out. So Tailwind's classes don't work in the
admin, an app's own components there included: style those with `<style>`.

## Running the app

The database and files are kept in `.tiny/` in the working directory: the app's root in dev, wherever `node build` runs
in production. Set the bucket's variables there, `S3_ENDPOINT` and the
[others](https://github.com/ampatspell/tiny/blob/main/server/README.md#settings), and the app backs them up to S3 each
day, to restore with `npx tiny restore` (see [Backups to
S3](https://github.com/ampatspell/tiny/blob/main/server/README.md#backups-to-s3)). They're read from the environment, so
they aren't declared in `src/env.ts`.

### Request logging

With [`tiny({ logging })`](https://github.com/ampatspell/tiny/blob/main/vite/README.md#logging)'s `http`, or `true`,
each request is logged once it's responded to, in dev and in production:

```
[tiny] http    12.3ms   GET /about 200
[tiny] http     1.8ms   query getCurrentUser 200
[tiny] http     8.7ms ✗ command updateUser 500
```

- A remote function's request has its kind and name. One that fails is responded to with a 200 all the same, with the
  error in the body: the line has the error's status instead, such as 400 for invalid arguments. So does a command's
  when a query it refreshes fails. `handleError` notes those, so an app with its own calls tiny's from it.
- Query strings aren't logged, as queries' arguments are in them, nor are bodies, IP addresses or users.
- An event stream is logged as it opens, not how long it stays open. The [events](#events) sent on it are a scope of
  their own, `events`: `did-save → everyone (3 connection(s))`, without their data.
- `/_public/health` isn't logged. Nor is what never gets to `handle`: static files, and what SvelteKit turns down
  before it, such as a cross-site remote call.
- A page the browser has already is a 200, not the 304 it's sent: SvelteKit only finds that out after `handle`.

What an app puts before `tiny.handle` in `sequence()` isn't timed.

### Health

`/_public/health` responds with 200 if the app can read its database, else 503: for what runs the app, such as the
healthcheck in the `docker-compose.yml` that
[`tiny generate docker`](https://github.com/ampatspell/tiny/blob/main/cli/README.md#generate-docker) adds. It checks
nothing else, so the app's own pages or a service it uses can't make it fail. It goes to [`onError`](#errors-module)
when it starts failing, not at each check, and the log says when it passes again. An app whose own hooks turn requests
away, such as those of anyone not signed in, has to let it through.

### Shutting down

In production, when the app is asked to stop (`SIGTERM`, as Docker does, or Ctrl+C), tiny ends its
[event streams](#events), as adapter-node waits for every connection to close, for up to its `SHUTDOWN_TIMEOUT` of 30
seconds. The browsers connect again by themselves. It also aborts the `signal` of each
[job](#work-that-outlives-a-request) the app started. Once the last request is done, and the jobs have ended, it closes
the database: it's on adapter-node's `sveltekit:shutdown`, so an app's own listener for that can't count on the
database.

The process then ends by itself, if nothing of the app's keeps it alive, such as a timer that isn't `unref()`ed.

It shuts down the same way when [`tiny restore`](https://github.com/ampatspell/tiny/blob/main/cli/README.md#restore)
asks it to restart, for a backup to be swapped in as it starts. Then it doesn't wait for such a timer for longer than 10
seconds.

## Exports

Every file in `src/lib` is exported, by its path: `src/lib/card.svelte` is `@ampatspell/tiny/card.svelte`,
`src/lib/utils/array.ts` is `@ampatspell/tiny/utils/array`.
[scripts/exports.ts](https://github.com/ampatspell/tiny/blob/main/backend/scripts/exports.ts) writes them into
`package.json` on each build; files and folders starting with `_` are left out.

Each `.d.ts` in `dist` has a declaration map pointing to its file in `src/lib`, which the package ships, so an editor's
go-to-definition on an import from `@ampatspell/tiny` opens the source instead.

## Development

The backend runs as a SvelteKit app of its own, without an app around it: `npm run dev:backend` from the repository
root serves it at http://localhost:5174. In its folder:

```sh
npm run dev       # the standalone app
npm run build     # svelte-package, then package.json exports, then publint
npm run build:dev # the same, without publint, and keeping dist: what the root's `npm run dev` builds first
npm run watch
npm run check
```

`build` empties `dist` first; `build:dev` and `watch` write over it instead. An editor's Svelte language server that
looks up `@ampatspell/tiny` while `dist` is empty doesn't look again, and shows "Cannot find module" until it restarts.
A new file in `src/lib` is a new export, which it doesn't see either: restart it then (Svelte: Restart Language
Server).
