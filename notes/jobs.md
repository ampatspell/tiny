# Background jobs

A design for what `startJob()` doesn't do, as of 2026-12-30. A draft, none of it built. Once it is, delete this file:
what was decided goes in `decisions.md`, what's left in `open.md`.

Decided so far:

- Schedules are `every: { hours: 24 }`. No times of day, which need a time zone and an answer for when clocks change.
- `every: 'start'` runs a job once each time the app starts. A job has one `every`, not a list.
- In dev, jobs with an interval are in the admin, but don't start by themselves. Those with `every: 'start'` do.
- tiny's own jobs run with the same API as the app's.
- A job goes on after a restart if it has a `state`, a schema for how far it is, or `isResumed: true`, if it keeps that
  elsewhere. Not both, which the type sees to: a `state` is only for going on.
- The admin has a list resource of the jobs, which shows each one's name, props, status, state and error, and can start
  one again. Jobs are in a table for that, from the first step on.

## Today

`startJob({ job, error })` (2026-12-21) runs a function in the background, given the services and a `signal`
([server.md](../backend/docs/server.md#work-that-outlives-a-request)). Shutting down aborts the signal, and the database
is closed once the job has ended. What it throws is reported.

What an app has to do itself, or can't:

1. **Know what's running.** The example in the docs keeps a `Set` of its own, to not send a post twice at once and to
   show that it's being sent.
2. **Run on a schedule.** Nothing for it.
3. **Go on after a restart.** A job that's stopped stays stopped until something starts it, and each deploy is a
   restart. How far it is has to be in a table of the app's.
4. **Know that a job wasn't started.** From `SIGTERM` until the last request is done, `startJob()` does nothing, and
   nothing says so: a command can respond as if it had.

tiny's own three go through `runJob` in `server/src/index.ts`, each repeating in its own way: see [tiny's own
jobs](#tinys-own-jobs).

## Not for this

- More than one process. The app is one, as events and sign-in attempts count on too, so no locks or leases between
  workers.
- A history of a job's runs, or of what it did, such as who got an email: that's a table of the app's.
- Stopping or cancelling a job that's running, decided 2026-12-30. A `signal` only asks: a job that ignores it goes on,
  and to end one for certain it'd have to run in a process or thread of its own, which can be killed.
- Work that has to happen exactly once. A process can end between doing something and noting it, so a job that's run
  again has to be written for that, as the docs' example is.

## Proposal

Jobs get names, defined in `src/tiny/jobs.ts` as emails are in `emails.ts`. All of the above needs a name: to list a
job, to say when it last ran, and to find its code again after a restart, which a function given to `startJob()` can't.

```ts
// src/tiny/jobs.ts
export default defineJobs(() => ({
  sendPost: job({
    schema: v.object({ id: v.string() }),
    run: async ({ signal, database, events }, { id }) => { … },
  }),
  deleteDrafts: job({
    every: { hours: 24 },
    run: async ({ database }) => { … },
  }),
}));
```

```ts
// In posts.remote.ts
await startJob({ name: 'sendPost', props: { id } });
```

`createTinyServer()` takes them as an option, as it does the thumbnails, and adds its own, named `tiny:…`. So `job()`
and what runs jobs are in `tiny-server`, which would need valibot, for the schemas.

### 1. Names, and a table

A `jobs` service beside `files` and `users`, `getJobs()` in a remote function: `list()`, `byId(id)` and `start(id)`, for
one that has a row. `startJob()` stays a function of its own, as it's called outside requests too.

- Each job has one row, by its name and props: starting it again reuses that. So the table is what there is now, not a
  history, and tiny's backup job, run each 15 minutes, is one row.
- A row has the job's `name`, `props`, `status`, `state` (step 3), `error`, and when it was started and ended.
- `error` is the message of what a `failed` job threw, for the admin to show. The stack is in the log, and goes to
  `onError`. It's kept while the job runs again, until it's `done`: so a schedule that had one when it fails was failing
  already, and isn't reported again, after a restart too.
- A job runs once at a time: starting one that's running does nothing. `startJob()` resolves to whether it was started,
  or why not: it's running already, or the app is shutting down. A command or a query can ask the service what's
  running, in place of the `Set`.
- An error is reported with the job's name, so `startJob()`'s `error` option goes. Not with its props, which can have
  emails in them that shouldn't get to Sentry: a job says what to add, `context: ({ id }) => ({ postId: id })`.
- Tidying deletes the rows of jobs done for a day, but for those with `every`. Failed ones stay until they're started
  again or deleted.

| Status    | What it is                                                                 |
| --------- | -------------------------------------------------------------------------- |
| `running` | Running now                                                                |
| `waiting` | Cut short, or started while shutting down: runs at the next start (step 3) |
| `stopped` | Cut short, and runs again only if it's started, or once it's next due      |
| `done`    | Finished                                                                   |
| `failed`  | Threw                                                                      |

A row that says `running` as the app starts was cut short by a crash: it's `waiting` if the job is one that goes
on after a restart, else `stopped`.

### In the admin

A resource that comes with tiny, as `emails()` does, read only, from `@ampatspell/tiny/resources/defined/jobs/jobs`.
`tiny generate jobs` adds it, with a `jobs.ts`:

```ts
export default defineResources(() => ({
  jobs: jobs(),
}));
```

- The list has tiny's jobs and the app's, each by its name and status, those running first. Those with `every` are there
  before their first run too.
- A job's screen shows its name, status, when it was started, ended and is next due, its error, and its props and state
  as JSON.
- Its header has buttons for a job that isn't running, whichever its status, each run with the props in its row:
  - "Start again" goes on from the state it has, if it `failed` or was cut short. One that's `done`, or has no state,
    runs from its beginning. It's also how a schedule is run by hand.
  - "Start over", only for one that has a state to go on from, begins with the state's default. It asks first, as it can
    do again what's done already, such as send the same emails.
  - "Delete" discards one that isn't on a schedule.
- One with `isResumed: true` has no "Start over": how far it is is in the app's table, which tiny can't reset.
- One whose props no longer fit its schema, or that's gone from `jobs.ts`, says so in a popup, and can only be deleted.

The buttons call commands of tiny's, for admins only, on the service: `getJobs().start(id)`, and with
`{ isStartingOver: true }`. An app's own page can call it too, in a command of its own.

Admins are sent `job-did-change`, `{ id, name, status }`, when a job starts or ends and when its state changes. The list
and the screen refresh their queries on it, so a job's progress shows as it goes, and an app's own page can do the same
with `useEvent()`.

- It doesn't have the props or the state: the queries give those, after checking who asks.
- A state that changes many times a second is sent once a second at most, and the last change always. Otherwise each
  email sent would be a query from each admin's open tab.

### 2. Schedules

- `every` is counted from the last run's start, which is kept in its row: counted in memory, a restart would either run
  each job again or put it off, and an app deployed daily might never run a daily one.
- Runs of a job never overlap. One that's due while the last still runs starts once that has ended.
- One that came due while the app was down runs once at the start, not once for each time missed.
- A last run later than now is by a clock that was wrong, and counts as none, as with backups.
- One that fails runs next when it's next due. It's reported when it starts failing, not each time, and the log says
  when it works again, as backups do now.
- `every: 'start'` runs a job once each time the app starts, whenever it last ran, without holding up the start. In dev
  too.
- There's no `'shutdown'`. A crash or a kill would skip it, Docker gives the app 10 seconds by default, and jobs are
  being stopped by then. An app has adapter-node's `sveltekit:shutdown` for what it can do there.
- In dev, one with an interval doesn't start by itself: it's in the admin, with when it's next due, its screen says that
  it doesn't, and the button there runs it. So a digest can't go to real people from a copy of production's data, and no
  job needs an option for it.
- None runs as the app is built.
- A job with `every` has no props. It can be started by name too, between its runs.

### tiny's own jobs

They come with step 2, and are what tries it out.

| Job               | Now                                                                | Then                                        |
| ----------------- | ------------------------------------------------------------------ | ------------------------------------------- |
| `tiny:tidy`       | At each start, and an hour after each run ends                     | `every: { hours: 1 }`                       |
| `tiny:thumbnails` | Once at each start, as thumbnails only change with the app         | `every: 'start'`                            |
| `tiny:backup`     | When the latest in the bucket is old enough, asked at least hourly | `every: { minutes: 15 }`, to ask the bucket |

- The bucket still says when a backup is due, not the table: `tiny backup` makes them too. So `BACKUP_EVERY_HOURS` isn't
  the job's `every`, only what it compares the latest's date with.
- Asked hourly, `BACKUP_EVERY_HOURS=1` would give one every other hour: the latest is a few seconds short of an hour old
  each second time. Hence 15 minutes, and a backup is up to that late. One that fails is also tried again after 15
  minutes, not an hour.
- `scheduleBackups` loses its timer, and its reporting of when backups start failing and work again. What stays is that
  a folder with another app's backups is reported once, and that a running `tiny backup` isn't a failure.
- Tidying is `every: isDev ? 'start' : { hours: 1 }`, picked as the app opens: in dev, where intervals don't run, unused
  files would pile up. In production it no longer runs at each start, only when it's due, and never as the app is built.
- `repeat()` in `server/src/utils.ts` goes: nothing else uses it.

### 3. Going on after a restart

- Opt-in for each job, as running it again has to be safe. One is run again if it has a `state`, a schema for how far it
  is, or `isResumed: true`, if it keeps that in a table of the app's, or needs nothing to go on.
- Without either, a job that was cut short is `stopped`, and one with `every` runs when it's next due.
- tiny runs the job again from its beginning, with the same props. What's done already is for the job to skip.
- Its row is there from when it's started. If it's stopped by `signal`, it's `waiting`, and the next start runs it. If
  it had just finished, it finds nothing left to do.
- That also settles point 4 of [Today](#today): one started while shutting down is `waiting`, and runs at the next
  start.
- One that throws keeps its state, and isn't tried again by itself: starting it again goes on from there, and deleting
  it in the admin discards it. Starting one that's `done` begins with the state's default. Until then its last one
  stays, for the admin to show.
- A row whose job is gone, or whose props or state the schemas turn down now, is reported, `failed`, and not run.
  Starting over instead could send emails twice.

The state is JSON in the row, so a job that's only a list to get through needs no table:

```ts
sendInvites: job({
  schema: v.object({ emails: v.array(v.string()) }),
  state: v.object({ sent: v.optional(v.number(), 0) }),
  run: async ({ signal, state }, { emails }) => {
    for (const email of emails.slice(state.current.sent)) {
      // Before it's sent: if the app is killed in between, one email is lost, rather than sent twice
      await state.set({ sent: state.current.sent + 1 });
      await sendEmail({ name: 'invite', props: {}, to: email });
      await setTimeout(150, undefined, { signal });
    }
  },
}),
```

Stopped after 4 of 10, it starts again with `sent` at 4, and sends the other 6. The admin shows the state as it goes,
and an app's own page can say "4 of 10".

It's not for what outlives the job: who got the email, trying one person again, or sending to new subscribers later. The
docs' example, which sends a post "to those it wasn't sent to yet", keeps its `postDeliveries` table, and goes on after
a restart by selecting those with `isSent` at 0, with `isResumed: true`.

Having both is a type error, as is `isResumed: false`, and `run` is given `state` only if there's a schema for it:

```ts
type JobDefinition<P, S> = {
  schema?: v.GenericSchema<Any, P>;
  // The same for both, by `S`: with a `run` in each half of the union, its arguments have no types where it's written
  run: (services: [S] extends [never] ? JobServices : JobServices & { state: State<S> }, props: P) => Promise<void>;
  // `every`, `context`, …
} & ({ state: v.GenericSchema<Any, S>; isResumed?: never } | { state?: never; isResumed?: true });

const job = <P = undefined, S = never>(definition: JobDefinition<P, S>) => definition;
```

Tried on 2026-12-30: `props` and `state` are typed in `run`, whatever order they're written in.

## What to watch for

- **A restored backup has the rows too.** With production's data restored in development, or an older backup in
  production, jobs that have finished since would start again: emails sent twice, to real people. Once a restore is
  swapped in, each row that's `running` or `waiting` has to become `stopped` before any runs. A schedule's last run goes
  back in time too, so what's due runs at once.
- **Props and state are kept.** They're in the table, so in backups too, and any admin sees them: no tokens or passwords
  in them. Nor in an error's message, which is in `error`.
- **Dev reloads.** When tiny's server modules reload, the app opens a second server, while a job of the first goes on.
  What's running has to be kept on `globalThis`, as `opened` is in `server/src/index.ts`, or it's started twice.
- **Import cycles.** `jobs.ts` would import `@ampatspell/tiny/server`, for `sendEmail()`, which loads `jobs.ts`. As with
  `src/tiny/server.ts`, that works only if the backend reads it when called, and the file uses what it imports inside
  its functions. `defineJobs` and `job` need a module of their own.
- **The table's name.** The server's tables are in the app's database, and an app may well want `jobs` for itself.

## To decide

1. **Is step 3 built too?** tiny's own jobs need the first two only, and nothing in this repo calls `startJob()` but the
   docs' example. Proposed: yes, last. With the table and the statuses there for the admin, it's little more, and it's
   what the state is for.
2. **Does `startJob({ job })` stay**, for a function without a name? Proposed: no, so that there's one way. A small job
   then takes an entry in `jobs.ts`, and each one shows in the admin.
3. **What's the same job?** Proposed: the same name and props. The other way is a `key` the job gives, for props that
   differ but shouldn't run side by side.
4. **How long do finished jobs stay in the list?** Proposed: a day.
