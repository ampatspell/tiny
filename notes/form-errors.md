# Form errors

A design, 2026-12-18, for the errors a form gets from saving, such as an email that's taken. They only reached the
console. All of it is built: see [Steps](#steps). The playground's `/_admin/email-taken`
reproduces one.

## Three kinds

- **A field's**: "Email is already used", beside the email, where its validator's error shows.
- **An array item's**: "This photo is in use", about a row as a whole. One about a field in a row is that field's.
- **The form's**: "Something went wrong", after the page's title.

All are kept in `Fields`, so that a form without a `ResourceEditor`, such as sign-in, has them too.

## What the remote function says

What went wrong, with `error()` and a `code`, as now:

```ts
error(409, 'Email is already used', { code: ErrorCode.emailTaken });
```

It doesn't name fields (decided 2026-12-18): it doesn't know the form's, and they won't always match its arguments, as
a `cover` saved as `coverId`.

Apps need codes of their own then, such as for a gallery's permalink that's taken: `code` in `App.Error` is
`ErrorCode | (string & {})`, any string, with tiny's still suggested.

A new optional `reason` in `App.Error` is the text to show whoever is editing, when it should say more than `message`
(decided 2026-12-18). The form shows `reason`, else `message`:

```ts
error(409, 'Email is already used', {
  code: ErrorCode.emailTaken,
  reason: 'Someone has signed up with this email. Try another.',
});
```

Beside a field's label there's little room: a long one is cut off, with all of it in a tooltip.

## Which field it's about

The editor says so in `knownErrors`, once for `create` and `save`, which call the remote function in `withKnownErrors`:

```ts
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

TypeScript doesn't type a subclass's property by its base class, so it has a type of its own: without one, a key there
is any `string`, which doesn't compile. `KnownErrors<this>` checks the key too, but an IDE doesn't complete it.

A call with errors of its own gives them to `withErrors`, which `withKnownErrors` calls too:

```ts
protected readonly save = async (id: string) => {
  const { email } = this.fields.serialized.all;
  await this.withErrors(
    () => saveUser({ id, email }),
    (error) => {
      if (isErrorCode(error, ErrorCode.emailTaken)) {
        return { field: 'email' };
      }
    },
  );
};
```

- The second function, `onError`, turns whatever was thrown into a `{ field }`, an `{ item }` for an array's item, a
  `{ message }` for the form, or a list of them. `undefined` leaves the error as it is.
- `message` is optional with a `field` or an `item`: left out, it's the error's `reason`, else its `message`, or
  "Something went wrong" for one that isn't an `error()`.
- `field` is a key of `define`'s, or a `Field`, for one in an array's item: `item.record.title`. A wrong key doesn't
  compile, and an IDE completes the right ones. For that, the editor's fields are inferred from a `this` parameter, not
  typed `keyof this['fields']['record']`.
- `withErrors` only translates: it rejects with a `FieldsError` that holds them, or with the error it got. So the rest
  of `save` doesn't run, and `create` still returns a `string`. If it caught the error instead, the users editor would
  go on to clear the typed password, and the other tabs would be told of a save that failed.
- A `save` with nothing to translate doesn't need it.

## Arrays

An array field sends its changes as a list, `serialized.dirty`: rows added, updated and deleted. A new row has no id,
but the list is the same on both sides, so a change's index in it says which row an error is about, new or not.

**The server** says which change it was at, in a new optional `index` in `App.Error`. `handleArrayChanges` adds it to an
`error()` its handlers throw, so they throw one as anywhere else:

```ts
await handleArrayChanges(links, {
  added: async (link) => {
    if (await isTitleTaken(link.title)) {
      error(409, 'Title is already used', { code: 'link-title-taken' });
    }
    …
  },
  …
});
```

A command that goes through the list by itself passes `index` too. It isn't a field's name, only which of its arguments'
entries it was at. `handleArrayChanges` handles deleted rows first, then updated, then added, but the index is the one
in the list as it was sent.

**The client** finds the row with a new `itemForChange(index)` on the array field, as `itemForField(field)` does:

```ts
(error) => {
  if (isErrorCode(error, 'link-title-taken')) {
    const item = this.fields.record.links.itemForChange(error.body.index);
    return { field: item?.record.title };
  }
};
```

- The array holds which rows it sent while `attempt` runs: the keyboard can still edit others meanwhile, which would
  move the indexes.
- `itemForChange` is `undefined` without an index, or with one that has no change. An error whose `field` or `item` is
  `undefined`, or is no longer in the form, shows as the form's: it's never dropped.
- `FilesGridLayout`'s `uploadFiles` keeps the changes in order, so a gallery's indexes match too.
- With two arrays in a command, the `code` says which one the index is in.
- The server stops at the first error, so one row is marked for each save.

**It has to roll back.** After an error every change is still unsaved, and the next save sends them all again: without a
transaction, the rows added before the error would be added twice. Galleries have one, and so does the README's example.

### Three places for one

| Rejection                     | About            | Hidden, before the next save, once       |
| ----------------------------- | ---------------- | ---------------------------------------- |
| `links.rejection`             | All of the rows  | One is added, deleted, restored or moved |
| `item.rejection`              | A row as a whole | It's deleted or restored                 |
| `item.record.title.rejection` | A field in a row | Its value changes                        |

- The array field's is `Field`'s own, such as "Too many photos": `{ field: 'links' }`. Nothing
  renders an array field's label, so nothing shows it by itself. `FilesGrid` shows it above
  "Add files".
- `FilesGrid` shows the selected photo's `item.rejection`, above its fields. One that isn't selected doesn't show
  its errors: see "Errors that stay hidden" in [open.md](open.md), which galleries need before they give a photo one.
- For other rows, an app's `page.svelte` renders each item's fields, which show their own errors. It shows
  `links.rejection` and `item.rejection` itself, with `form/content/rejection.svelte`.

## Who catches it

`ResourceEditor`, once, around the app's `create`, `save` and `destroy`, with `fields.attempt`:

```ts
return await this.fields.attempt(async () => {
  const result = await cb();
  notifyDidSave();
  return result;
});
```

`attempt(cb)` runs `cb`. If it throws, it sets the errors and resolves to `undefined`: what has to wait for success goes
inside `cb`. The last errors stay until `cb` is done, then go or are replaced at once: cleared before it, the same one
again would go and come back, and the form would jump.

A form of the app's own, without an editor, calls `attempt` itself.

| Thrown                                         | Shown                                           | Reported (`captureError`)  |
| ---------------------------------------------- | ----------------------------------------------- | -------------------------- |
| A `FieldsError`, from `withErrors`             | Where it says: a field, row or form             | No                         |
| Another `error()`, such as a 403               | Its `reason`, else its `message`, as the form's | No                         |
| An unknown error on the server, a 500          | "Something went wrong", as the form's           | No: the server has already |
| Anything else: offline, a failed upload, a bug | "Something went wrong", as the form's           | Yes                        |

So an app whose editors don't call `withErrors` is fixed by updating too: it shows "Email is already used" after
the page's title instead of beside the email.

## In the fields

- `fields.rejection` is the form's error: whatever was thrown that isn't about a field, unknown errors included.
- `field.rejection` is the one a save gave that field. `field.error` stays the validator's. `field.touched.error`, which
  `container.svelte` shows, is the validator's, else the rejection: no field's component changes.
- An array field has one too, as any field: see [Arrays](#arrays).

How long they last:

- A field's rejection shows only while its value is the one that was rejected: typed back, it shows again.
- The form's stays until the next save is done, as any field may be what fixes it.
- `rollback()` (Discard) clears them all.
- `isValid` ignores rejections. Otherwise `touch()` would refuse to save the same value again, though it may be free by
  then.

## Where they show

- A field's: beside its label, as now.
- The form's: in the page's header, after the title, on one line, as the first of the editor's accessories,
  `resources/editor/rejection.svelte`: what doesn't fit is cut off, with all of it in a tooltip. In the "Add new"
  floater, under the title, where a long one wraps. The backend renders both, so an app's `page.svelte` doesn't change.
  It has `role="alert"`.
- A row's and an array's: where the form puts a `<Rejection model={item} />`, one of its content, as `Fields` is. Not a
  prop of `Form`: a resource has one, with all of its rows.
- Not in the page's content, where it was at first: it pushed a layout that fills the page, such as a gallery's, out of
  shape, and scrolled away with a long form.
- Opening another of a list's items clears them, as it's the same editor.
- A failed delete: the form's. `withBusy.destroy` no longer rejects, but resolves to whether it was deleted, and
  `delete.svelte` goes to the list only then.

## Steps

1. Done. The fields: `attempt`, `withErrors`, `FieldsError`, and `rejection` on both `Fields`
   and `Field`. Any `code` in `App.Error`, and `reason` and `index`.
2. Done. `ResourceEditor`: `attempt` in `saving` and `destroy`, and its own `withErrors`. The form's error on the page
   and in the floater; `delete.svelte`.
3. Done. `withErrors` in `/_admin/email-taken`, then in the users template's editor and the playground's.
4. Done. Arrays: `index` from `handleArrayChanges`, `itemForChange`, `item.rejection`, and the array's and the selected
   photo's in the files grid. The playground's `/_admin/row-errors` is to try it on, but for the grid.
5. Done. Sign-in and sign-up use `attempt` in place of their own `error` and `refusalOf`: `signIn()` and `signUp()` now
   reject, instead of `false`. A used email shows beside its field.
6. Done. The README, `agents.md` and a changeset, with each step.

## Not in this

- Which photo a failed upload was: it's the form's, as the upload runs before the command, with no index.
- Arrays in an array's rows: an error has one `index`, the inner array's, which doesn't tell the outer row.
- More than one error from a command. `withErrors` can give a list, but `error()` has one `code` and one `index`.
- Arguments the command's schema turns down: a 400, "Bad Request", as the form's.
- Errors that stay hidden: a list's `add`, photos that aren't selected and deleted rows, in [open.md](open.md).

## To decide

- `rejection` is the name for now.
