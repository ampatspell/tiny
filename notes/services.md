# An app's own services

A design for services that an app adds beside tiny's `database`, `files`, `users`, `auth` and `events`, as of
2027-01-02. A draft, none of it built. Once it is, delete this file: what was decided goes in `decisions.md`, what's
left in `open.md`.

Decided on 2027-01-02:

- An app's services are flat beside tiny's, `({ database, posts, steps })`, not under a `services` of their own.
- There's no `getServices()`: `getTiny()` gives the app's services with tiny's, in a request or not.
- `getServer()` goes: what an app's server code shares is a service. `server.ts` keeps the hooks and `devEmails`.
- It goes in the next release, with jobs and whatever else is done by then.

## Today

Say that a post is published by a button in the admin, and also by a job, at a time someone picked. Both update its row
and send an event, and there's no good place for the code they share:

- `getDatabase()` and `getEvents()` need a request, so they can't be counted on in a job:
  [they work in some runs and throw in others](#what-to-watch-for).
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

export const createPosts = ({ database: { db }, events }: Services) => {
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
- It can use `sendEmail()` and `startJob()`, which work anywhere. It isn't given the `jobs` service, as a job isn't
  either.

| Where                  | How                                                    |
| ---------------------- | ------------------------------------------------------ |
| Anywhere on the server | `const { posts } = await getTiny()`, as for tiny's own |
| A job                  | `({ posts })`, beside `database` and `steps`           |
| A hook of SvelteKit's  | `event.locals.posts` too, as for tiny's own            |

`getTiny()` is `async` only as its first call opens the app: after that, it resolves at once. A service itself uses what
it's given, not `getTiny()`, whose type has the app's services in it. `getDatabase()` and the others like it stay, as
short ways to tiny's own in a request.

### Names

A service can't have a name that tiny has in one of those places:

- tiny's services: `database`, `files`, `users`, `auth`, `events` and `jobs`;
- what a job is given: `signal`, `report` and `steps`;
- what else `getTiny()` gives: `handle`, `handleError`, `startJob` and `timezone`.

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

- `App.Locals` extends `Tiny.Services`, with a `services.ts`, with an empty one and without the file. Without it, the
  type comes out as `unknown`, so that case needs a type of its own: `{}`.
- The names are checked on what the function returns, `(tiny: Services) => S & { [K in Taken]?: never }`. As a
  constraint, `S extends { [K in Taken]?: never }`, those names end up in `S`, and nothing compiles.

## Not for this

- **Replacing or extending tiny's services.** An app's are beside them.
- **Closing a service**, such as a connection it keeps open, as the app shuts down or reloads. In dev, each reload would
  leave one behind. Nothing needs it yet. Repeated work is a job with an `every`, which tiny does stop.
- **Services for one request**, such as one that knows who's signed in. Pass the user as an argument.

## Another way, not proposed

**Have `getDatabase()` and the others work without a request**, so that plain functions could be shared. They could read
the one app that's open, instead of `event.locals`. It's the smaller change, and would do for the post above. But
nothing would show what a function depends on, a job would have two ways to get the database, and what's made once with
the database, such as a cache, would still have no place. If all that's wanted is to share functions, this is the one to
take instead.

## What to watch for

- **Transactions.** SQLite has one connection, so a service that uses its own `db` while the caller is in a transaction
  waits forever. One that's called in a transaction has to take it as an argument, as `startJob()` takes `tx`. The
  backend exports no type for that argument yet.
- **Calling `getDatabase()` in a service.** A job that a command starts runs in the context of that request, so there it
  works. The same job throws when it runs by its `every` or after a restart (tried on 2027-01-02 for the context, with
  an `AsyncLocalStorage` of its own). That's so in any job now, services or not. Proposed: `startJob()` runs each job
  outside the request's context, as those that are due already do, so that it always throws and is found at once.
- **Import cycles.** A service can import `@ampatspell/tiny/server`, which loads `services.ts`. So the backend reads the
  file with a function, as it does `jobs.ts`, and `defineServices` has a module of its own.
- **Secrets.** The Vite plugin keeps `server.ts` out of the browser. It has to do the same for `services.ts`.

## Steps

1. `server`: the `services` option of `createTinyServer()`, given to the jobs, and each job run outside a request's
   context.
2. `vite` and `backend`: `virtual:tiny/services`, `defineServices()` and `Tiny.Services`, and the services on
   `event.locals`, `getTiny()` and `JobServices`. The app doesn't start with a name that's taken.
3. `cli`: an empty `services.ts` in `generate bootstrap`, and its line in `tiny.d.ts`.
4. `getServer()`, `Tiny.Server` and the `server` in `Tiny.Register` go. The backend still reads `server.ts` for the
   hooks. `.changeset/server-hooks.md`, which isn't released yet, changes with it.
5. Docs: a topic of its own in `backend/docs`, `modules.md`, `agents.md`, the packages' READMEs and the comment in the
   `server.ts` that `generate bootstrap` copies.
