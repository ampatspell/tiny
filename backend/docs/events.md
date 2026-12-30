# Events

The server pushes events to the app's browsers as Server-Sent Events, from `/_public/events`.

The app's events are typed in `src/tiny/events.ts`, which also says who connects: signed-in users only, or anonymous
visitors too, who get `broadcast` events only:

```ts
// src/tiny/events.ts
import { defineEvents } from '@ampatspell/tiny/events/define';

export default defineEvents<{ 'order-paid': { id: string } }>(() => ({ anonymous: true }));
```

`getEvents()` sends them:

```ts
import { getEvents } from '@ampatspell/tiny/server';

getEvents().send(user.id, 'order-paid', { id }); // to each tab of that user
getEvents().sendToRole('admin', 'order-paid', { id }); // to everyone with that role
getEvents().broadcast('order-paid', { id }); // to everyone connected
```

A [job](server.md#work-that-outlives-a-request) is given `events`; elsewhere outside a request, `(await getTiny()).events`. A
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
| `job-did-change`   | Admins                      | Nothing: for the app to listen for, such as to show how a job is doing   |

`job-did-change` has a [job](server.md#work-that-outlives-a-request)'s `id`, `name` and `status`, and is sent once it's
scheduled, starts, reports how it's doing, goes on with its steps, is cancelled, ends or is deleted, which leaves out
the `status`. While it runs, that's once a second at most. It doesn't have the props, the report or the steps: a query
with `getJobs()` gives those, after checking who asks. It isn't sent as the app starts or shuts down, which can stop
jobs too.

An editor's save sends `did-save` through the `didSave` command, so other devices refresh too, not only other tabs. For
what else changes data, such as a button of the app's own in the admin, `notifyDidSave()` from
`@ampatspell/tiny/events/events.svelte` sends it, for whoever is signed in. This tab doesn't refresh, so the command
refreshes the queries it changes, as an editor's do.

To reach only this browser's tabs, such as the app's pages open beside `/_admin`, `emitEvent()` sends an event
over the `tiny` `BroadcastChannel` instead of the server: no other browser or device gets it. The tab that emits gets it
too, and listeners can't tell it from one the server sent. It needs no connection, so it reaches anonymous visitors
even without `anonymous: true`:

```ts
import { emitEvent } from '@ampatspell/tiny/events/events.svelte';

emitEvent('order-paid', { id }); // to this browser's tabs only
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
      emitEvent('did-update-field', { key: 'message:label', value: after });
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
