# An app's own services

A design for services that an app adds beside tiny's database, files, users, auth and events, as of 2027-01-02. A draft,
none of it built. Once it is, delete this file: what was decided goes in `decisions.md`, what's left in `open.md`.

Decided on 2027-01-02:

- An app's services are flat beside tiny's, `({ db, posts, steps })`, not under a `services` of their own.
- `await getTiny()` gives all of them, tiny's and the app's, in a request or not. `getDatabase()`, `getFiles()`,
  `getUsers()`, `getAuth()`, `getEvents()` and `getJobs()` go. A `getServices()` beside it was turned down: it'd be a
  second function for the same open app.
- The database is `db`, Kysely itself, in place of `database`, the service with Kysely in it.
- The services aren't on `event.locals` any more: that'd be a second way to get them, there mostly for the six
  functions.
- `getServer()` goes: what an app's server code shares is a service. `server.ts` keeps the hooks and `devEmails`.
- It goes in the next release, with jobs and whatever else is done by then.

## Today

Say that a post is published by a button in the admin, and also by a job, at a time someone picked. Both update its row
and send an event, and there's no good place for the code they share:

- `getDatabase()` and `getEvents()` need a request, so they can't be counted on in a job: [they work in some runs and
  throw in others](#what-to-watch-for).
- A job is given the services, so a shared function has to take them as arguments, and each that calls it passes them
  on.
- `src/tiny/server.ts` is for what the app's server code shares, but it loads before the database is open. It can hold
  an API client, not something made with the database.

## Proposal

An app defines its services in `src/tiny/services.ts`, with a function that's given tiny's:

```ts
// src/tiny/services.ts
import { defineServices } from '@ampatspell/tiny/services';
import { createPosts } from './services/posts';

export default defineServices((tiny) => ({
  posts: createPosts(tiny),
}));
```

```ts
// src/tiny/services/posts.ts
import type { Services } from '@ampatspell/tiny/server';

export const createPosts = ({ db, events }: Services) => {
  const publish = async (id: string) => {
    await db.updateTable('posts').set({ isPublished: 1 }).where('id', '=', id).execute();
    events.sendToRole('admin', 'post-published', { id });
  };

  return { publish };
};
```

A remote function gets them from `getTiny()`, and a job beside tiny's:

```ts
// In posts.remote.ts
export const publishPost = command(v.string(), async (id) => {
  await assertRole('admin');
  const { posts } = await getTiny();
  await posts.publish(id);
  void getPost(id).refresh();
});
```

```ts
// In src/tiny/jobs.ts
publishPost: job({
  schema: v.object({ id: v.string() }),
  run: async ({ posts }, { id }) => {
    await posts.publish(id);
  },
}),
```

- A service is whatever the function returns: an object of functions, a class, an API client. tiny doesn't look at it.
- One that uses another is given it there: `const posts = createPosts(tiny)`, then `createDigest(tiny, posts)`.
- It knows nothing of a request. Who may call it, and which queries to refresh, stays in the remote function.
- Nor does it know of a job. The `steps`, `report()` and what's skipped after a restart stay in the job, which calls the
  service for the work of each step. What takes long can take a `signal`, as any function can.
- A service is made once, so what's of one run or one call isn't kept in it. It can make an object for that, as [the
  playground's `countdown.build()`](#in-the-playground) does.
- It can use `sendEmail()` and `startJob()`, which work anywhere. It isn't given the `jobs` service, as a job isn't
  either.

### getTiny()

It gives tiny's services already. Now it takes the place of the six functions beside it, each for one of them:

```ts
export const getGalleries = query(async () => {
  await assertRole('admin');
  const { db } = await getTiny();
  return await db.selectFrom('galleries').selectAll().execute();
});
```

- It works anywhere on the server: in a remote function, a `+server.ts`, a hook, a job, or a function that they share.
  The six need a request.
- It's `async` only as the first call opens the app. Once that's open, it resolves at once.
- `db` is Kysely, as `getDatabase()` gave it. An app has no use for the rest of the database service, such as
  `migrate()` and `copy()`: nothing outside tiny calls it. It isn't named `database`, as that's the service in tiny's
  own code, and `createTinyServer()` still gives it.
- So a job and a service are given `db` too. What tiny itself needs of the service, it gets elsewhere: the `backup` job
  from its tools, and the health check from a module of the backend's own. The `timezone` that `getTiny()` has,
  `@internal`, moves there too.
- It has `jobs` too, which neither a job nor a service is given: `const { jobs } = await getTiny()`.
- It keeps `handle` and `handleError`, for an app with its own `hooks.server.ts`. `startJob()` is an export already, so
  it's no longer there too.

A job is given the services, so it only calls `getTiny()` for `jobs`. One that runs as the app starts, such as with
`every: 'start'`, can begin right before the app is open: there, it waits for that. That can't get stuck, as opening the
app doesn't wait for the jobs.

### Names

A service can't have a name that tiny has:

- tiny's services: `db`, `files`, `users`, `auth`, `events` and `jobs`;
- what a job is given: `signal`, `report` and `steps`;
- SvelteKit's hooks, which `getTiny()` gives: `handle` and `handleError`.

One that does is a type error in `services.ts`, and the app doesn't start, as with a job named `backup`. The type error
is unclear: it's also on the services beside the one with the name. So the message as the app starts has to name it.

### When they're made

Once, as the app opens: after the migrations, and before any job runs. That has to be inside `createTinyServer()`, which
starts the jobs itself, before `getTiny()` resolves. So it takes the function as an option, `services`, and gives what
it returns to the jobs.

- If the function throws, the app doesn't start, as with a migration that fails.
- It isn't `async`. An API that's down would keep the whole app down, and an `await getTiny()` in it would wait for
  itself. A service that has to connect does so when it's first used.
- In dev, they're made again each time the server's modules reload.
- They're also made as the app is built, where a key from the environment can be missing. So making one shouldn't need
  the key, nor do any work.

### Types

`tiny.d.ts` registers the file, as it does the others, and `Tiny.Services` is what its function returns. `Services` from
`@ampatspell/tiny/server` stays tiny's own: it's what the function is given, so it can't have the app's in it.

There's one cycle. Jobs are typed by the services, and `startJob()` by the jobs. So a service whose return type is
inferred from `startJob()` is typed by itself, which is an error. Tried on 2027-01-02, in a small model of the types:

| In a service                                                | Compiles                               |
| ----------------------------------------------------------- | -------------------------------------- |
| `await startJob(…)`, with nothing of it returned            | Yes                                    |
| `return await startJob(…)`, or something worked out from it | No: "implicitly has return type 'any'" |
| The same, with the return type written out                  | Yes                                    |

The error names the service's function, so it can be found, but it doesn't say what to do: the docs have to.

Also tried, and works:

- A function that gets the database from `getTiny()`, its return type inferred, called in a job and in a service.
- All of it with a `services.ts`, with an empty one and without the file. Without it, the type comes out as `unknown`,
  so that case needs a type of its own: `{}`.
- The names are checked on what the function returns, `(tiny: Services) => S & { [K in Taken]?: never }`. As a
  constraint, `S extends { [K in Taken]?: never }`, those names end up in `S`, and nothing compiles.

## Not for this

- **Replacing or extending tiny's services.** An app's are beside them.
- **Closing a service**, such as a connection it keeps open, as the app shuts down or reloads. In dev, each reload would
  leave one behind. Nothing needs it yet. Repeated work is a job with an `every`, which tiny does stop.
- **Services for one request**, such as one that knows who's signed in. Pass the user as an argument.

## Why not only functions

With `getTiny()`, a plain function can be shared by a command and a job too, and for the post above that would do:

```ts
export const publishPost = async (id: string) => {
  const { db, events } = await getTiny();
  …
};
```

Services are for the rest: what's made once, with the database or a key, such as a cache or an API client, and what
should show what it depends on. An app without either needs no `services.ts`.

## What to watch for

- **Transactions.** SQLite has one connection, so a service that uses its own `db` while the caller is in a transaction
  waits forever. One that's called in a transaction has to take it as an argument, as `startJob()` takes `tx`.
  `Services['db']` types it, as Kysely's transactions are a `Kysely` too.
- **What needs a request, in a job.** `assertUser()` and `getRequestEvent()` need one. A job that a command starts runs
  in the context of that request, so they work there. The same job throws when it runs by its `every` or after a
  restart. (Tried on 2027-01-02 for the context, with an `AsyncLocalStorage` of its own.) Proposed: `startJob()` runs
  each job outside the request's context, as those that are due already do, so that it always throws and is found at
  once.
- **Import cycles.** A service can import `@ampatspell/tiny/server`, which loads `services.ts`. So the backend reads the
  file with a function, as it does `jobs.ts`, and `defineServices` has a module of its own.
- **Secrets.** The Vite plugin keeps `server.ts` out of the browser. It has to do the same for `services.ts`.

## In the playground

The playground's first service is `countdown`, with the work that its `countdown` job does now. Its `build()` makes a
countdown for one run. The job keeps its steps and its report, and calls that countdown in each step.

```ts
// src/tiny/services/countdown.ts
import { setTimeout } from 'node:timers/promises';

type CountdownOptions = { seconds: number; signal?: AbortSignal };

/** Makes countdowns, each a second at a time. */
export const createCountdown = () => {
  /** A countdown from `seconds`, which `signal` stops. */
  const build = ({ seconds, signal }: CountdownOptions) => {
    const wait = async () => {
      await setTimeout(1000, undefined, { signal });
    };

    /** Gets ready to count. */
    const setup = async () => {
      await wait();
    };

    /** One second, with `left` to go: `tick()` counts it. */
    const createItem = (left: number) => {
      const tick = async () => {
        await wait();
      };

      return { left, tick };
    };

    /** Makes an item for each second there is to count: with 3, 2 and 1 left. */
    const items = () => {
      return Array.from({ length: seconds }, (_, index) => createItem(seconds - index));
    };

    /** Tidies up after the last second. */
    const cleanup = async () => {
      await wait();
    };

    return { setup, items, cleanup };
  };

  return { build };
};
```

```ts
// src/tiny/services.ts
export default defineServices(() => ({
  countdown: createCountdown(),
}));
```

```ts
// src/tiny/jobs.ts
countdown: job({
  schema: v.object({ seconds: v.pipe(v.number(), v.integer(), v.minValue(1)) }),
  run: async ({ countdown, signal, report, steps }, { seconds }) => {
    const c = countdown.build({ seconds, signal });

    await steps.run({
      name: 'setup',
      run: async () => {
        await c.setup();
      },
    });

    await steps.forEach({
      name: 'countdown',
      items: c.items(),
      key: (item) => `${item.left}`,
      run: async (item) => {
        report({ left: item.left, total: seconds });
        await item.tick();
      },
    });

    await steps.run({
      name: 'cleanup',
      run: async () => {
        await c.cleanup();
      },
    });
  },
}),
```

- `c.items()` makes the items, and each does its own work, by its `tick()`. `steps.forEach()` gives `run` the item, so
  it needs no change. Only the item's `key` is kept: after a restart the items are made again, and those done are
  skipped.
- A countdown doesn't keep how far it is: the job's steps do. After a restart `build()` makes another, and a count of
  its own would begin from the top, while the steps go on from the second they were at.
- It uses none of tiny's services. It's there to see that an app's service reaches a job, with its types.
- The admin's Countdown page and its `startCountdown` command stay as they are: they start the job.

## Steps

1. `server` and `backend`: `db` in place of `database`, and `getTiny()` in place of the six functions. They're in about
   60 lines of the templates and the playground, and 30 of the docs. `event.locals` loses the services, and `App.Locals`
   their types: tiny's own four `+server.ts` files, `assertNewId()` and `getVerifiedToken()` call `getTiny()`. All but
   the health check are `async` already.
2. `server`: the `services` option of `createTinyServer()`, given to the jobs, and each job run outside a request's
   context.
3. `vite` and `backend`: `virtual:tiny/services`, `defineServices()` and `Tiny.Services`, and the app's services in
   `getTiny()` and `JobServices`. The app doesn't start with a name that's taken.
4. `cli`: an empty `services.ts` in `generate bootstrap`, and its line in `tiny.d.ts`.
5. `playground`: [the `countdown` service](#in-the-playground), and the job that uses it. Run it from the admin's
   Countdown page, and stop and start it again, to see that it goes on from the second it was at.
6. `getServer()`, `Tiny.Server` and the `server` in `Tiny.Register` go. The backend still reads `server.ts` for the
   hooks. `.changeset/server-hooks.md`, which isn't released yet, changes with it.
7. Docs: a topic of its own in `backend/docs`, `modules.md`, `agents.md`, the packages' READMEs and the comment in the
   `server.ts` that `generate bootstrap` copies.
