# Fields

An editor's `fields` are what `this.define()` is given a function for, which makes each field with the maker for its type
and the key of the editor's data it edits. TypeScript refuses a key whose data is of another type:

```ts
export class PostEditor extends ResourceEditor<Post, PostValues> {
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
  Preview, which renders it with the app's [markdown](markdown.md) components in place of the input until Edit: those
  of `variant`, for text a page renders in [one](markdown.md#variants). A `password` takes neither. A `textarea`'s
  Preview is as tall as the textarea, and scrolls. A `textarea` with `rows: 'fill'` takes up the height its form has
  left, 6 lines at least. The form is to fill the page too, `<Form size="fill">`; in a `FilesGrid`, it does.
  `autofocus` is for the first field of a new item, `autofocus: this.isNew`.
- `number`: left blank, it becomes its `fallback`, 0 without one.
- `boolean`: a checkbox. SQLite has no booleans: see [below](#booleans) for storing one.
- `date`: a day, such as `2026-12-16`, or `''` once cleared.
- `dropdown`: one of `items`, an array of `{ label, … }`, whose `identifier` key is the value: with
  `identifier: 'value'`, the item `{ value: 'draft', label: 'Draft' }` is stored as `draft`. It may not be blank, unless
  given a `validator` that isn't required: then it has a blank item too, which stores `''`.
  Its `value` has the type of the data, such as `'draft' | 'published'`, and the items' values have to be of it.
- `file`: a file picked or dropped, `accept` listing its MIME types (`images` from `@ampatspell/tiny/utils/utils` for
  images), previewed as the [thumbnail](files.md#thumbnails) `variant`. See [below](#files).
- `array`: rows of a table of their own, each with fields. See [below](#arrays).

The resource's `page.svelte` renders them, each with its label and error, one below another, or a few in a row. An
error that doesn't fit beside its label is cut off, with all of it in a tooltip:

```svelte
<script lang="ts">
  import Form from '@ampatspell/tiny/form/form.svelte';
  import Content from '@ampatspell/tiny/form/content/content.svelte';
  import Fields from '@ampatspell/tiny/form/content/fields.svelte';
  import type { PostEditor } from './posts.svelte';

  let { editor }: { editor: PostEditor } = $props();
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
protected readonly create = async (id: string) => {
  await createPost({ ...this.fields.serialized.all, id });
};

protected readonly save = async (id: string) => {
  const dirty = this.fields.serialized.dirty;
  if (dirty) {
    await savePost({ ...dirty, id });
  }
};
```

A form on a page of the app's own, without an editor, makes its fields with `createFields()`: see
[A form](pages.md#a-form).

## Options that follow state

When reactive state that `this.define()`'s function reads changes, it makes the fields again, without their unsaved
edits. Give an option that follows such state as a [`getter()`](models.md#a-model-with-options), which changes only the
option:

```ts
import { getter } from '@ampatspell/tiny/utils/options';

readonly fields = this.define(({ string }) => ({
  name: string('name', { description: getter(() => (this.isAdmin ? undefined : 'Ask an admin to change it')) }),
}));
```

A query that an editor, or any other class, reads the `current` of has to be held in a field of its own, such as one
that fills a dropdown:

```ts
export class PostEditor extends ResourceEditor<Post> {
  private readonly query = getAuthors();
  private readonly authors = $derived(this.query.current ?? []);

  readonly fields = this.define(({ dropdown }) => ({
    authorId: dropdown('authorId', { items: getter(() => this.authors), identifier: 'id' }),
  }));
}
```

With `$derived(getAuthors().current ?? [])` nothing holds it: if the browser collects garbage before the result arrives,
SvelteKit drops the query, and the dropdown stays empty. One that's awaited, as in a component, is kept.

## Booleans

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

## Why a save failed

When `create`, `save` or `destroy` throws, the editor stays as it is, and says why in its header, or in "Add new", above
the fields. A list's `add`, which has no form, says it in a popup. Of an `error()` from a remote function it shows the
`reason`, if it has one, else the `message`:

```ts
error(409, 'Not deleted', { reason: 'A post with comments has to stay.' });
```

Any other error, such as being offline or a bug, shows as "Something went wrong". One thrown in the browser also goes to
[`onError`](modules.md#errors-module), as the server's own do.

To show one beside the field it's about, `knownErrors` returns which field that is, by its key, and `create` and `save`
call the remote function in `this.withKnownErrors()`. Returning nothing leaves the error where it was:

```ts
import { ErrorCode, isErrorCode } from '@ampatspell/tiny/errors';
import type { KnownErrors } from '@ampatspell/tiny/fields/models/errors';

protected readonly knownErrors: KnownErrors<UserEditor> = (error) => {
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

## Validators

From `@ampatspell/tiny/fields/models/validator.svelte`: `notBlank`, `optionalPermalink` (`a-z`, `0-9` and `-`, or blank),
`requiredEmail`, `requiredPassword` and `optionalPassword` for a new password (4 to 250 characters, with no whitespace
at either end), and `currentPassword` for one to sign in with. `valibot()` makes one of a
[valibot](https://valibot.dev) schema, `isRequired` marking the field as one to fill in:

```ts
const url = valibot({ isRequired: true, schema: v.pipe(v.string(), v.url('Should be a URL')) });
```

They're for whoever edits. The remote function that stores the values has a schema of its own, as anyone can call it.

## Files

The column is the file's id, `file_id`. The query adds the stored file to each row as `file`, `undefined` without one,
with `await getFiles().attach(rows, 'fileId')` from `@ampatspell/tiny/server`. The editor's `transform` makes it what
the field edits, and `save` uploads the one picked, then stores its id. A file field's serialized value is `{ file }`,
without one if the file was removed:

```ts
import { files } from '@ampatspell/tiny/files.svelte';

const transform = (data: Post) => {
  return { ...data, file: files.asUniversal(data.file) };
};

type PostValues = ReturnType<typeof transform>;

export class PostEditor extends ResourceEditor<Post, PostValues> {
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

## Arrays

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

A new item has no rows yet, as they're stored with it: leave them out of its form, with an
[`add`](resources.md).

The field has its `items`, each with its fields as `record`, and `delete()`, `restore()`, `isNew`, `isDeleted`,
`isValid` and `hasError`, whether it shows an error; and `add(data)`, `reorder(items)`, `clear()` and `restore()`. A
deleted item's fields don't have to be valid for the form to save. Nothing renders one but for files: a grid of photos,
added, named and reordered, is the `FilesGrid` that
[galleries](https://github.com/ampatspell/tiny/tree/main/cli/templates/galleries) uses. For other rows, render each
item's `record` in `page.svelte`, with buttons for the rest.

Its `serialized.dirty` is a list of changes, rows added, updated and deleted. `arrayChanges()` from
`@ampatspell/tiny/server` is their schema, given a row's own, and `handleArrayChanges()` hands each to what stores it.
A row that's added has an `id` already, made in the browser by `add()`: store it, so that the editor knows the row once
it's saved, such as to keep a photo selected. When a save's reply gets lost, as the network goes down, the next one sends
them all again: `onConflict` updates the rows it added already, instead of failing. Do it in a transaction, so that a
save is stored as a whole or not at all.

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
              .values({ ...link, postId: id })
              .onConflict((oc) => oc.column('id').doUpdateSet(link).where('postLinks.postId', '=', id))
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
protected readonly knownErrors: KnownErrors<PostEditor> = (error) => {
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
all of them, `{ field: 'links' }`, the array's. `FilesGrid` shows both, a photo's while it's selected, in place of the
form's other fields: when a save fails for something that isn't shown, it selects the first photo with an error, or none
if it's the form's, and where the sidebar they're in is closed, as on a narrow screen, it opens it. `grid/file.svelte`
tints each one red given the `hasError` of the `item` snippet. For other rows, `page.svelte` shows them with a
`Rejection`, from `@ampatspell/tiny/form/content/rejection.svelte`, which is nothing without one:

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
