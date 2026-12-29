# Resources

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
    edit: { load: getMessage, model: MessageEditor },
  }),
  galleries: list({
    icon: TablerPhoto,
    list: { load: getGalleriesList, model: GalleriesList },
    edit: { load: getGallery, model: GalleryEditor },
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
adds it at once instead, without `defaults`, then opens its screen, or says in a popup [why it
failed](fields.md#why-a-save-failed); the button follows the action's `isDisabled` and `isHidden`. Without `defaults` or
`add`, items can't be added.

The floater shows the editor's `page`, or its own `add`, if it has one: a component with only what's needed to add the
item, the rest being edited on its screen. It's given `{ editor }`, as the `page` is, and has only the `Fields`, without
a `Form` and its `Content`:

```ts
import Page from './page.svelte';
import Add from './add.svelte';

export class GalleryEditor extends ResourceEditor<Gallery> {
  readonly page = Page;
  readonly add = Add;
}
```

A field that it leaves out keeps its value from `defaults`, and is still checked: if that one isn't valid, "Add" does
nothing, with no field there to say why.

A new item's id is made in the browser. `create` is given it, for the remote function to store the item with, and a
list's `add` makes its own with `createId()` from `@ampatspell/tiny/utils/id`. The function takes it as `IdSchema`, and first
checks that it's new:

```ts
import { assertNewId, assertRole, getDatabase } from '@ampatspell/tiny/server';
import { IdSchema } from '@ampatspell/tiny/utils/schema';

export const createPost = command(v.object({ id: IdSchema, title: v.string() }), async (values) => {
  await assertRole('admin');
  await assertNewId('posts', values.id);
  await getDatabase().insertInto('posts').values(values).execute();
  void getPosts().refresh();
});
```

It isn't when the network went down after the item was stored, but before the browser heard of it, and "Add" is pressed
again. `assertNewId()` then rejects with `ErrorCode.idTaken`: "Add new" says that the item was already added, and the
list shows it. Without it, a second try would fail as "Something went wrong", or as a permalink that's taken.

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

An editor is made once for each item opened, or its "Add new" floater, and keeps the unsaved edits, also when its data
is refreshed, as it is once anything is saved in another tab: only a field whose saved value has changed takes that one.
What its class fields read as it's made stays as it was then. What has to follow a change is `$derived`, such as by who
is signed in:

```ts
import { useCurrentUser } from '@ampatspell/tiny/auth/utils.svelte';

private readonly account = useCurrentUser();
readonly isAdmin = $derived(this.account.current?.role === 'admin');
```

Save shows in an editor's header once something is edited. ⌘Enter, or Ctrl+Enter, saves too.

An editor's `accessories`, an array of components each given `{ editor }` as its `page` is, adds buttons to its screen's
header, in order, before Save, with a line between them and tiny's own. Make one with what tiny's own are made with: the
header's `Button`, an icon with its label in a tooltip; `useConfirm()`, which asks first; and `useBusy()`, which keeps
the page's other buttons from being pressed while it runs:

```svelte
<!-- src/tiny/resources/posts/publish.svelte -->
<script lang="ts">
  import { useBusy } from '@ampatspell/tiny/busy.svelte';
  import { useConfirm } from '@ampatspell/tiny/confirm';
  import Button from '@ampatspell/tiny/header/button.svelte';
  import { notifyDidSave } from '@ampatspell/tiny/events/events.svelte';
  import TablerMail from '@ampatspell/tiny/icons/tabler--mail.svelte';
  import { publishPost } from './posts.remote';
  import type { PostEditor } from './posts.svelte';

  let { editor }: { editor: PostEditor } = $props();

  let busy = useBusy();
  let confirm = useConfirm();

  let onClick = async (reference: HTMLElement) => {
    if (await confirm({ reference, title: 'Publish?', confirm: 'Publish' })) {
      await busy.with(() => publishPost({ id: editor.id }));
      notifyDidSave();
    }
  };
</script>

<Button label="Publish and email subscribers" icon={TablerMail} {onClick} />
```

```ts
export class PostEditor extends ResourceEditor<Post> {
  readonly accessories = [Publish];
}
```

`notifyDidSave()` has the app's other tabs, the preview included, refresh, as they do once an editor saves: call it after
what changes data. `confirm()` resolves to whether it was confirmed. With `cancel: false` it has only the one button, to say what came of
something; without a `reference`, it opens in the middle of the window.

An editor's `fields` are what it edits: see [Fields](fields.md).

`isHidden: true` leaves a resource out of the sidebar; its screens still open by URL.

A resource can be defined in a file of its own and added to the object by its name, `galleries,`:

```ts
// src/tiny/resources/galleries.ts
import { list } from '@ampatspell/tiny/resources/define';

export const galleries = list({ … });
```

See [message](https://github.com/ampatspell/tiny/tree/main/playground/src/tiny/resources/message) in the playground for
a whole resource.
