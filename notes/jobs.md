# Background jobs

A design for what `startJob()` doesn't do, as of 2026-12-30. What's built is ticked in [Building it](#building-it).
Once all of it is, delete this file: what was decided goes in `decisions.md`, what's left in `open.md`.

Decided:

- Schedules are `every: { hours: 24 }`, counted from the last run's start, the first run at once, or a time of day,
  each day, `every: { day: '00:00' }`, or on one weekday, `every: { monday: '07:00' }`.
- The app has one [time zone](#the-time-zone), for its log and its jobs.
- `startJob()` takes `at`, a moment to start the job at, once: such as emails at midnight, set up at 5pm.
- A job can be [cancelled](#cancelling), before it starts and while it runs: `cancelled` is a status of its own. One
  that runs is asked to stop, by its `signal`, not killed.
- `every: 'start'` runs a job once each time the app starts. A job has one `every`, not a list.
- In dev, jobs with an interval or a time of day are in the admin, but don't start by themselves. Those with `every:
'start'` do.
- `startJob()` takes a job by its name only, not a function: there's one way, and each job shows in the admin. Even a
  small one has to be defined in `jobs.ts`.
- A job is the same as another if it has the same name and [the same props](#the-same-props).
- If an app has a `jobs.ts`, what isn't in it doesn't run. tiny's own jobs, `backup`, `tidy` and `thumbnails`, are there
  as `...tiny()`, which `tiny generate jobs` writes. An app without the file has those three. `BACKUP_EVERY_HOURS` and
  `BACKUP_KEEP_DAYS` go, for the `every` and `keepDays` in `tiny({ backup: { … } })`.
- `retry: { hours: 1 }` runs a job that failed again by itself.
- A job goes on after a restart if it has `isResumed: true`. What it has done already it keeps in named
  [steps](#steps), which tiny saves and skips the next time, or in a table of the app's. There's no `state` with a
  schema, as was decided first: it had one place for how far a job is, and a job can have several tasks.
- `report()` has a job [say something](#what-a-job-says), text or JSON, that the admin shows. It needs no steps.
- The admin has a list resource of the jobs, which shows each one's name, props, status, steps and error, and can start
  one again. Jobs are in a table for that, from the first part on.
- The table is `jobs`, without a prefix, as `users` and `files` are.
- Finished jobs stay in the list for a week, for now.
- All three parts are to be [built](#building-it), in their order: names and the table, schedules, then going on after a
  restart. They're released together, as the first two each need changes in apps.

## Today

`startJob({ job, error })` (2026-12-21) runs a function in the background, given the services and a `signal`
([server.md](../backend/docs/server.md#work-that-outlives-a-request)). Shutting down aborts the signal, and the database
is closed once the job has ended. What it throws is reported.

What an app has to do itself, or can't:

1. **Know what's running.** The example in the docs keeps a `Set` of its own, to not send a post twice at once and to
   show that it's being sent.
2. **Run on a schedule**, or once at a later time. Nothing for either.
3. **Go on after a restart.** A job that's stopped stays stopped until something starts it, and each deploy is a
   restart. How far it is has to be in a table of the app's.
4. **Know that a job wasn't started.** From `SIGTERM` until the last request is done, `startJob()` does nothing, and
   nothing says so: a command can respond as if it had.

tiny's own three, which nothing in the app names, go through `runJob` in `server/src/index.ts`, each repeating in its
own way: see [tiny's own jobs](#tinys-own-jobs).

## Not for this

- More than one process. The app is one, as events and sign-in attempts count on too, so no locks or leases between
  workers.
- A history of a job's runs, or of what it did, such as who got an email: that's a table of the app's.
- Killing a job, decided 2026-12-30. Cancelling asks it to stop, by its `signal`: one that ignores it goes on. To end
  one for certain it'd have to run in a process or thread of its own, which can be killed.
- Work that has to happen exactly once. A process can end between doing something and noting it, so a job that's run
  again has to be written for that, as the docs' example is.

## Proposal

Jobs get names, defined in `src/tiny/jobs.ts` as emails are in `emails.ts`. All of the above needs a name: to list a
job, to say when it last ran, and to find its code again after a restart, which a function given to `startJob()` can't.

```ts
// src/tiny/jobs.ts
export default defineJobs(() => ({
  ...tiny(),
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

`createTinyServer()` takes them as an option, as it does the thumbnails. So `job()` and what runs jobs are in
`tiny-server`, which would need valibot, for the schemas.

### 1. Names, and a table

A `jobs` service beside `files` and `users`, `getJobs()` in a remote function: `list()`, `byId(id)` and `find({ name,
props })`, which give [jobs](#what-the-service-gives), and for one that has a row, `start(id)`, `cancel(id)` and
`destroy(id)`. `startJob()` stays a function of its own, as it's called outside requests too.

- Each job has one row, by its name and props: starting it again reuses that. So the table is what there is now, not a
  history, and tidying, run each hour, is one row.
- A row has the job's `name`, `props`, `status`, `error`, [`report`](#what-a-job-says), whether it's continued, how
  often it crashed the app, when it was started and ended, and when it's to start, if that's later (part 2).
- `error` is the message of what a `failed` job threw, for the admin to show. The stack is in the log, and goes to
  `onError`. It's kept while the job runs again, until it's `done`: so a schedule that had one when it fails was failing
  already, and isn't reported again, after a restart too.
- A job runs once at a time: starting one that's running does nothing. A command or a query can ask the service what's
  running, in place of the `Set`.
- Other jobs run beside it, as many as there are: no limit, until that's a problem, such as with 50 posts scheduled for
  midnight.
- An error is reported with the job's name, so `startJob()`'s `error` option goes. Not with its props, which can have
  emails in them that shouldn't get to Sentry: a job says what to add, `context: ({ id }) => ({ postId: id })`.
- Tidying deletes the rows of jobs done for a week, but for those with `every`. Failed and cancelled ones stay until
  they're started again or deleted.

| Status       | What it is                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------- |
| `scheduled`  | To start at a later time (part 2)                                                           |
| `running`    | Running now                                                                                 |
| `waiting`    | Cut short, or started while shutting down: runs at the next start (part 3)                  |
| `stopped`    | Cut short, and runs again only if it's started, or once it's next due                       |
| `done`       | Finished                                                                                    |
| `failed`     | Threw                                                                                       |
| `cancelling` | Asked to stop, and still running                                                            |
| `cancelled`  | Cancelled, before it started or as it ran: runs only if it's started, or once it's next due |

A row that says `running` as the app starts was cut short by a crash: it's `waiting` if the job is one that goes on
after a restart, else `stopped`. One that says `cancelling` is `cancelled`.

### Starting one

```ts
const { id, status } = await startJob({ name: 'sendPost', props: { id: post.id }, tx });
```

`status` is what came of it:

| Status      | What it is                                                                                      |
| ----------- | ----------------------------------------------------------------------------------------------- |
| `started`   | It runs                                                                                         |
| `scheduled` | It's to start at its `at` (part 2)                                                              |
| `running`   | It was running already, or `cancelling`: nothing was started                                    |
| `stopping`  | The app is shutting down: it's `waiting` if it goes on after a restart (part 3), else `stopped` |

- In a transaction, `tx` has to be given. The job's row is then saved with the rest, and it starts only if that's
  committed. Without it, `await startJob()` never ends, and holds up the database: the row waits for the transaction to
  end, as SQLite has one connection, and the transaction for `startJob()`.
- Kysely has no hook for a commit, and needs none: once the row is inserted with `tx`, a query for it on `db`, which
  isn't awaited, waits for the transaction to end, and then finds the row, or doesn't. Tried on 2026-12-30, the hang
  too.

### Jobs that hang or crash

- `timeout: { minutes: 5 }` on a job aborts its `signal` once it has run for that long. It has `failed` then, with an
  error that says so, and is tried again if it has a `retry`. One that ignores its `signal` stays `running`, but it's
  reported as the time is up. Without a `timeout`, a job that waits for an answer that never comes is `running` until
  the app restarts, and nothing says so.
- A job that crashes the app would do so at each start, if it's run again then: the app would never stay up. So its row
  counts how often it said `running` as the app started. At 3 in a row it's `failed`, is reported, and runs only if it's
  started by hand, one with `every` too. Any other end sets the count back.
- Shutting down isn't a crash: the rows of the jobs that run are changed as it begins, not as they end, so one that
  ignores its `signal` and is killed isn't counted. Nor is any in dev, where Ctrl+C ends the process.

### What a job says

```ts
indexPosts: job({
  every: { day: '03:00' },
  run: async ({ database, report }) => {
    const posts = await getPosts(database);
    for (const [index, post] of posts.entries()) {
      report({ indexed: index, total: posts.length });
      await indexPost(database, post);
    }
    report(`Indexed ${posts.length} posts`);
  },
}),
```

- `report()` takes a line of text, or anything that's JSON, for the admin to show. It's for people: nothing goes on
  from it, which is what [steps](#steps) are for, and a job needs none to use it.
- There's one, the latest, in the job's row: each replaces the one before. It isn't a history, which the log is.
- It has nothing to do with errors, which are reported to `onError`: this one stays in the app.
- It isn't awaited. It's saved once a second at most, and the last one always, as the job ends: so it can be called for
  each item of a long list. What's given is turned into JSON at once, so it can be changed after.
- It stays once the job has ended, whichever way: one that `failed` has both `{ indexed: 31, total: 50 }` and its error.
- A run from the beginning begins without one, as does any of a job that has no steps. One that goes on, after a
  restart, by a `retry` or by hand, keeps the last one until the job gives another, as its steps are kept: those that
  are skipped don't say anything again. The admin says "continued" beside its status, by `isContinued`: the report
  itself is only ever the job's.
- It can be called in a [step](#steps) too, as it's in the same `run`. It's still the job's, not the step's.
- tiny's own jobs have one too: "Deleted 4 unused files", or how big the backup was.

### Cancelling

Each job has a `signal` of its own, `AbortSignal.any()` of the one for shutting down and one that `cancel(id)` aborts.
So a job written to stop as the app shuts down can be cancelled too, with nothing more in it.

- One that's running is `cancelling` until it ends, then `cancelled`, whether it threw or returned: as with shutting
  down, that isn't a failure, and isn't reported.
- One that ignores its `signal` runs to its end, and is `cancelling` all the while. The admin says that it was asked to
  stop, not that it has.
- One that's `scheduled` (part 2) is `cancelled` at once, and so is one that `failed` and has a `retry` to come.
- One with `every` that waits for its next run, whether it's `scheduled` or `done`, is `cancelled` too, and skips that
  run: tomorrow's digest isn't sent, the one after it is, a week later if it's weekly. It skips one, so cancelling it
  again before then does nothing. To end a schedule for good, take it out of `jobs.ts`. If a `retry` comes first, only
  that is dropped.
- Its row stays, with its steps: one cancelled after 4 of 10 emails sends the other 6 if it's started again, and one
  that failed there, was to send the rest at midnight and was cancelled still knows of the 4. Deleting it would forget
  them.
- It isn't run again by itself, as one that's `waiting` is: not after a restart either, even if the app shuts down
  before it has ended. One with `every` runs when it's next due, after the run that was skipped, if one was.
- `cancelled` is a status, not an error in `error`: that says what the job threw, and would lose why it failed before.
- `cancel(id)` resolves to whether there was anything to cancel: a job may have ended just before.

### The same props

Props are the same if they're the same JSON once the job's schema has parsed them, with each object's keys sorted.
That's what the row has, and what's unique in the table, with the name.

- The order they're written in doesn't matter, nor a key the schema doesn't have, nor whether a default is given or left
  out. What the schema changes, such as with `v.trim()`, is compared as changed.
- All else does: `1` isn't `'1'`, `'a'` isn't `'A'`, and a list in another order is another list.
- No library for it: a helper in `server/src/utils.ts` sorts the keys, in `JSON.stringify`'s replacer, and a unique
  index on the name and the props compares the text. `backend`'s `equals()` would have to load each of a job's rows, and
  couldn't keep out a second one.
- A job without a schema has no props, saved as the text `null`, not as SQL's `NULL`: SQLite takes each `NULL` as
  different from the others, so such a job would get a row each time.
- What the schema gives has to be JSON, which its type sees to: no `Date`, not even one made by a transform. It's parsed
  again when it's read from the row, so parsing it twice has to give the same as once.
- As the app starts, the rows' props are parsed again, and saved as they come out. Otherwise a default added in a deploy
  would make other props of the same ones, and a post that's `scheduled` could be scheduled again beside it. If two rows
  come out the same, the one changed last is kept, and the other is reported, `failed`, with its props as they were. If
  those are what they both come out as, it gets the kept one's from before instead. It can't be started, only deleted,
  for as long as the kept one is there.

So props should say what a job is about, not have what it works on: `{ id }` of a post. With a list of emails in them,
as in [`sendInvites`](#3-going-on-after-a-restart), one more email makes it another job, which sends to all of them
again.

### What the service gives

`byId(id)` resolves to the job with that id, or `undefined`. `list()` resolves to all of them, and `find()` to the one
with a name and props, for a page that has a post's id and not its job's.

```ts
type JobRow = {
  id: string;
  status: JobStatus;
  /** The message of what it last threw, until it's `done`; `null` if there's none. */
  error: string | null;
  /** What it last gave `report()`; `null` if nothing since it was last started from its beginning. */
  report: Json;
  /** Whether it was last started to go on with the run before: after a restart, by a `retry` or by hand. */
  isContinued: boolean;
  /** When it runs by itself: its definition's. `null` if it doesn't. */
  every: JobInterval | JobTime | 'start' | null;
  /** When it's to start: its `at`, or when its `every` or `retry` is next due. `null` if none. */
  startsAt: string | null;
  /** The run by its `every` that was skipped, while that's to come. `null` if none. */
  skippedAt: string | null;
  /** When it was last started; `null` if it wasn't yet. */
  startedAt: string | null;
  /** When it last ended; `null` if it hasn't yet, or runs now. */
  endedAt: string | null;
  /** The steps it has come to, in that order: a `forEach()` is one. */
  steps: JobStep[];
};

type JobStep = {
  name: string;
  status: JobStepStatus;
  /** The message of what it last threw, until it's `done`; `null` if there's none. */
  error: string | null;
  /** How many of a `forEach()`'s items there are, and how many are which; `null` for a `run()`. */
  progress: { total: number; done: number; failed: number; unknown: number } | null;
};

/** One item of a `forEach()`, by its `key`. */
type JobStepItem = { key: string; status: JobStepStatus; error: string | null };

/** One of the jobs `jobs.ts` defines: a union by `name`, or only `N`'s. */
type Job<N extends JobName = JobName> = {
  [K in N]: JobRow & { isValid: true; name: K; props: PropsOf<K> };
}[N];

/** One whose job is gone from `jobs.ts`, or whose props its schema turns down now: as they are in the row. */
type InvalidJob = JobRow & { isValid: false; name: string; props: Json };

/** What a job is found by: its name and props, which one without a schema leaves out. */
type JobKey<N extends JobName> =
  undefined extends PropsOf<N> ? { name: N; props?: undefined } : { name: N; props: PropsOf<N> };

type JobsService = {
  list: () => Promise<(Job | InvalidJob)[]>;
  byId: (id: string) => Promise<Job | InvalidJob | undefined>;
  // `& { name: N }` is what `N` is inferred from: it can't be from `JobKey`, which depends on it
  find: <N extends JobName>(key: JobKey<N> & { name: N }) => Promise<Job<N> | InvalidJob | undefined>;
  /** The items of a step, such as those that failed. */
  items: (options: { id: string; step: string; status?: JobStepStatus }) => Promise<JobStepItem[]>;
  // `start`, `cancel`, `destroy`
};
```

An id doesn't say which job it is, so `byId()` gives any of them, and `isValid` and `name` tell which. `find()` is given
the name, so only `isValid` is left to check:

```ts
const job = await getJobs().byId(id);
if (job?.isValid && job.name === 'sendInvites') {
  job.props.emails; // string[]
  const invite = job.steps.find((step) => step.name === 'invite');
  invite?.progress?.done; // number | undefined, such as 12 of `total`: it may not have come to that step yet
}

const sending = await getJobs().find({ name: 'sendPost', props: { id } });
sending?.status; // whether it's valid or not
```

- `props` are what the schema gives, parsed as the row is read: `undefined` for a job without one.
- A step's name is any string to the types, as steps are only known by running the job. The items aren't in `steps`, as
  there can be thousands.
- `isValid` is for a row from before a deploy. Without it, the types would say that its props are what they no longer
  are. The admin shows such a job too, as JSON.
- Times are as the other tables' are, SQLite's text in UTC, `2026-12-30 00:45:58`.
- `find()` compares the props as [`startJob()`](#the-same-props) does, and leaves them out for a job that has none.
- `JobName` is the names in `Tiny.Jobs`, those in `jobs.ts`, once `tiny.d.ts` registers it.
- `PropsOf` is read from the arguments of the job's `run`, which have the exact type, and not from `schema`, which is
  optional.

### In the admin

A resource that comes with tiny, as `emails()` does, read only, from `@ampatspell/tiny/resources/defined/jobs/jobs`.
`tiny generate jobs` adds it, with a [`jobs.ts`](#tinys-own-jobs):

```ts
export default defineResources(() => ({
  jobs: jobs(),
}));
```

- The list has the jobs, each by its name and status, those running first, then those scheduled, by when they start.
  Those with `every` are there before their first run too.
- A job's screen shows its name, status, whether it's continued, when it was started, ended and is next to start, its
  error, its report, as it is if it's text or else as JSON, its props as JSON, and its steps: `export` done, `invite` 12
  of 50, 2 failed. Those it hasn't come to yet aren't there, as tiny can't know of them. A `forEach()` lists its items
  that failed or are `unknown`, by their `key`.
- Its header has "Cancel", for one that's running, `scheduled`, to be tried again or to run next by its `every`. For the
  last, it says which run is skipped, and when the one after is.
- It also has buttons for a job that isn't running, whichever its status, each run with the props in its row:
  - "Start again" goes on from the steps it has, if it `failed`, was cut short or was cancelled. One that's `done`, or
    has none, runs from its beginning. It's also how a schedule is run by hand.
  - "Start over", only for one that has steps to go on from, forgets them first. It asks before that, as it can do again
    what's done already, such as send the same emails.
  - "Start now", in place of "Start again", runs one that's `scheduled` without waiting for its time.
  - "Delete" discards one without `every`, its steps too.
- One that keeps how far it is in a table of the app's has no "Start over", as it has no steps: tiny can't reset that.
- One whose props no longer fit its schema, or that's gone from `jobs.ts`, says so in a popup, and can only be deleted.

The buttons call commands of tiny's, for admins only, on the service: `getJobs().start(id)`, and with `{ isStartingOver:
true }`, `cancel(id)` and `destroy(id)`. An app's own page can call it too, in a command of its own.

Admins are sent `job-did-change`, `{ id, name, status }`, when a job is scheduled, cancelled or deleted, starts, is
asked to stop or ends, and when its report or one of its steps changes. Of one that's deleted, `status` is `undefined`.
The list and the screen refresh their queries on it, so a job's progress shows as it goes, and an app's own page can do
the same with `useEvent()`.

- It doesn't have the props, the report or the steps: the queries give those, after checking who asks.
- For the report and the steps that's once a second at most, and the last change always. Otherwise each email sent would
  be a query from each admin's open tab.

### 2. Schedules

- An interval is counted from the last run's start, which is kept in its row: counted in memory, a restart would either
  run each job again or put it off, and an app deployed daily might never run a daily one.
- The first run, with no last one to count from, is at once, as the app starts with the job: so a deploy shows whether
  it works, as with backups now. It also means that a new digest is sent as it's deployed.
- So the time of day it runs at can move. One that started at 15:32 is due at 15:32 the next day, but if the app is down
  then and back at 18:00, it runs at 18:00 from then on. Running it by hand moves it too, a restart alone doesn't.
  That's for work nobody waits for, such as deleting what's old: the rest takes a [time of day](#at-a-time-of-day).
- The time of a run that was [skipped](#cancelling) is in the row too, and what's next due is counted from that if it's
  later than the last start. So neither a restart nor running the job by hand brings the skipped one back.
- Runs of a job never overlap. One that's due while the last still runs starts once that has ended.
- One that came due while the app was down runs once at the start, not once for each time missed.
- A last run later than now is by a clock that was wrong, and counts as none, as with backups.
- One that fails runs next when it's next due, or after its `retry`. It's reported when it starts failing, not each
  time, and the log says when it works again, as backups do now.
- `every: 'start'` runs a job once each time the app starts, whenever it last ran, without holding up the start. In dev
  too.
- There's no `'shutdown'`. A crash or a kill would skip it, Docker gives the app 10 seconds by default, and jobs are
  being stopped by then. An app has adapter-node's `sveltekit:shutdown` for what it can do there.
- In dev, one with an interval or a time of day doesn't start by itself: it's in the admin, with when it's next due, its
  screen says that it doesn't, and the button there runs it. So a digest can't go to real people from a copy of
  production's data, and no job needs an option for it.
- None runs as the app is built.
- A job with `every` has no props. It can be started by name too, between its runs.

### At a time of day

```ts
sendDigest: job({ every: { day: '07:00' }, … }),
sendWeekly: job({ every: { monday: '07:00' }, … }),
```

- Each day at that time, or each week on that weekday, `monday` to `sunday`, in the app's time zone.
- When it's next due is the first such time after its last start, or, before its first, after the app first started with
  it: so it isn't run as it's deployed, as one with an interval is.
- After a [restore](#what-to-watch-for), it's the first such time after that.
- It doesn't move. Running it by hand at 10:00 leaves it at 07:00, and one that came due while the app was down runs
  once it's back, then at 07:00 again. A weekly one that was due on Monday can so run on Tuesday, and is next due on
  Monday.
- A weekly one that fails is run again a week later, unless it has a [`retry`](#trying-again), so it likely needs one.
- Clocks that change: a time that's skipped that day runs as much later, 03:30 at 04:30, and one that comes twice runs
  the first time, as `Temporal` has it. In Riga those are 03:00 to 03:59, so 00:00 is each day once.
- One day or weekday, and one time: two are a type error. Two jobs can share a function, for Mondays and Thursdays.
- Not a date of the month, until an app needs one.

```ts
type JobDay = 'day' | 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

type Digit = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

type Hour = `${0 | 1}${Digit}` | `2${0 | 1 | 2 | 3}`;
type Minute = `${0 | 1 | 2 | 3 | 4 | 5}${Digit}`;

/** `00:00` to `23:59`. */
type TimeOfDay = `${Hour}:${Minute}`;

/** A time, by its day. Each has the others as `never`: a union alone would take two of them. */
type JobTime = {
  [K in JobDay]: { [P in K]: TimeOfDay } & { [P in Exclude<JobDay, K> | 'hours' | 'minutes']?: never };
}[JobDay];

type JobInterval = JobDuration & { [P in JobDay]?: never };
```

A time that isn't one, such as `25:00`, `24:00` or `7:00`, is a type error, which suggests `07:00` for the last. It's a
union of 1440 strings, which costs the type check next to nothing (tried on 2026-12-30). A `string`, such as from a
variable of the environment, has to be cast, so the time is checked as the app starts too, and one that's wrong fails.

### The time zone

`tiny({ timezone })` is the app's. It's built for the log (2026-12-30), and jobs at a time of day are to use it too:

- There's no variable for it, and the build fails with one that doesn't exist.
- Without it, it's the local time of where the app runs, usually UTC in Docker. An app with a job at a time of day
  then logs which zone that is as it starts, as 07:00 is likely not the one that's meant.
- When a job is due is worked out again as the app starts, so another zone applies to those that have run before too.
- Nothing else depends on it: intervals are lengths of time, `at` is one moment, and what's saved is in UTC. A midnight
  that someone picks is made in their browser, `date.setHours(24, 0, 0, 0)`, not on the server.
- The admin shows times in the browser's zone, and a time of day with the app's: `Each day at 07:00, Europe/Riga`, or
  `Each Monday at 07:00, Europe/Riga`.

### At a later time

```ts
await startJob({ name: 'sendPost', props: { id }, at });
```

- `at` is a `Date`, one moment, once. Whoever picks it does in their own time zone, in the browser, so tiny needs none.
- The job's row is `scheduled` until then. As it's in the table, a restart before that loses nothing, whether or not the
  job goes on after one: it hasn't begun. If the app is down at that time, the job runs once it's back, however late. So
  does one whose `at` has passed.
- Starting a `scheduled` job again, with the same name and props, replaces its time, or runs it now without `at`. One
  that's running isn't scheduled, and `startJob()` says so.
- Its props are what they were, but what it loads by them is as it is by then: a post is sent with the edits made since.
- In dev it runs at its time too, as someone there asked for it.
- Not for a job with `every`.
- Node's timers take 24.8 days at most, and one set for longer fires at once: the time left has to be waited for in
  parts.

### Trying again

```ts
sendInvites: job({ …, retry: { hours: 1 } }),
```

- It takes `hours`, `minutes` or both, as `timeout` and the interval of `every` do.
- One that `failed` runs again by itself that long after it ended, or when its `every` is due, if that's sooner. It's
  tried until it's `done`, or cancelled, and only the first failure is reported.
- For any job, with `every` or without. It's opt-in, as running a job again has to be safe: it goes on from its steps,
  or runs from its beginning without any.
- When it's due is in its row, as `startsAt`, so a restart doesn't put it off, or bring it forward.
- One that's cut short as it's tried again is tried again that long after, though it's `stopped`.
- In dev, one with an interval or a time of day isn't tried again by itself, as it isn't run.

### tiny's own jobs

They come with part 2, and are what tries it out. tiny has the jobs, and the app says whether and when each runs.
`tiny generate jobs` writes a `jobs.ts` with them, and `tiny generate bootstrap` does too:

```ts
// src/tiny/jobs.ts
export default defineJobs(() => ({
  ...tiny({
    backup: { every: { hours: 24 }, keepDays: 30 },
    tidy: {},
    thumbnails: {},
  }),
}));
```

- Each takes an `every`, and `backup` a `keepDays` too. What's left out is as in the table, so `...tiny()` is the same
  as the above: the generated file has them written out to show what there is to change.
- `false` in place of the options leaves one out: `tiny({ thumbnails: false })`. It's `false` in `jobs.ts` too, so
  tiny knows it from one that's missing by mistake, and `JobName` is without it.
- It's one function, not one for each: a job that tiny adds later then comes with an update.

```ts
type TinyJobsOptions = {
  backup?: { every?: JobInterval | JobTime; keepDays?: number } | false;
  tidy?: { every?: JobInterval | JobTime | 'start' } | false;
  thumbnails?: { every?: JobInterval | JobTime | 'start' } | false;
};

type TinyJobs<O extends TinyJobsOptions> = {
  [K in keyof TinyJobsOptions]-?: O[K] extends false ? false : JobDefinition<undefined>;
};

const tiny = <const O extends TinyJobsOptions = {}>(options?: O): TinyJobs<O> => { … };
```

| Job          | Now                                                                | `every`, unless it's given       |
| ------------ | ------------------------------------------------------------------ | -------------------------------- |
| `backup`     | When the latest in the bucket is old enough, asked at least hourly | `{ hours: 24 }`                  |
| `tidy`       | At each start, and an hour after each run ends                     | `{ hours: 1 }`, `'start'` in dev |
| `thumbnails` | Once at each start, as thumbnails only change with the app         | `'start'`                        |

- An app without a `jobs.ts` has `tiny()`: that's the default, as each of `src/tiny`'s files has one. They're in the
  admin's list as any other, and `JobName` is their names.
- A `jobs.ts` takes the default's place, and isn't added to it, so one written by hand for a first job of the app's can
  lack `...tiny()` by mistake. The log says at each start which of the three are missing, but for those that are
  `false`. No `backup` with the bucket's variables set is also reported to `onError`, as that can lose data.
- `backup` is a job as any other, with `retry: { hours: 1 }` and `isResumed: true`, so one that a deploy cuts short
  runs at the next start. When it's due is in its row, not in the bucket: a `tiny backup` between two doesn't put the
  next one off, and only makes one more.
- The first backup to another bucket is made when one is next due, or by hand, in the admin.
- `keepDays` is how long a backup is kept, 30 days unless it's given. It's an option of `tiny()`, not one of the job's
  props: those say which job it is, so another number would make another job, with a row and a first run of its own.
- Only the job deletes old backups, once it has made one. `tiny backup`, which doesn't load `jobs.ts`, only adds one.
  For an app without the job, `tiny backup --keep-days 30` deletes them too.
- The bucket's variables stay in the environment: they're of where the app runs, and `tiny backup` and `tiny restore`
  read them. An app whose instances need other intervals can read a variable of its own in `jobs.ts`.
- Without the bucket's variables, `backup` isn't scheduled, and started by hand it fails, saying which are missing. In
  dev, where it doesn't run by itself, the admin's button does what `tiny backup` does.
- A folder with another app's backups is an error as any other, reported once. A `tiny backup` that's running isn't a
  failure: the job is `done`, as a backup is being made.
- They need what an app's jobs aren't given, such as the directory and the settings: tiny gives it to them by itself.
- None runs as the app is built, as tidying and thumbnails do now.
- `scheduleBackups` in `server/src/s3/schedule.ts` goes, and `repeat()` in `server/src/utils.ts`: nothing else uses it.

### 3. Going on after a restart

- Opt-in for each job, with `isResumed: true`, as running it again has to be safe. Without it, a job that was cut short
  by a restart is `stopped`, and one with `every` runs when it's next due.
- tiny runs the job again from its beginning, with the same props. What's done already is skipped: by tiny, if it's in
  [steps](#steps), or else by the job.
- Its row is there from when it's started. If shutting down stops it, it's `waiting`, and the next start runs it. If
  it had just finished, it finds nothing left to do.
- That also settles point 4 of [Today](#today): one started while shutting down is `waiting`, and runs at the next
  start.
- One that throws keeps its steps, and without a `retry` isn't tried again by itself: starting it again goes on from
  there, and deleting it in the admin discards them. One that's `stopped` keeps them too, so `isResumed` only says
  whether it's run again by itself.
- Starting one that's `done` forgets its steps first. Until then they stay, for the admin to show. Giving it an `at`, or
  skipping its next run, forgets them at once: it's no longer `done` then, and nothing else says that it was.
- So does a run that's due by its `every`, however the last one ended: today's digest isn't the rest of yesterday's, and
  goes to those who got that too. Only a `retry`, a restart or starting it by hand goes on with the last run.
- A row whose job is gone, or whose props the schema turns down now, is reported, `failed`, and not run.

### Steps

A job doesn't need any: most just do their work in `run`, and begin again if they're run again. One that shouldn't do
again what it has done already can have named steps, and tiny remembers each that's done:

```ts
sendInvites: job({
  schema: v.object({ emails: v.array(v.string()) }),
  isResumed: true,
  run: async ({ steps }, { emails }) => {
    const { url } = await steps.run({ name: 'export', run: () => exportList() });

    await steps.forEach({
      name: 'invite',
      items: emails,
      key: (email) => email,
      pause: 150,
      afterCrash: 'skip',
      run: (email) => sendEmail({ name: 'invite', props: { url }, to: email }),
    });

    await steps.run({ name: 'notify', run: () => notifyAdmins() });
  },
}),
```

Stopped after 12 of 50 emails, it starts again with `export` skipped, its `url` as it was, sends the other 38, and then
runs `notify`.

- `run()` resolves to what its step returns, which is saved as JSON, and given again when the step is skipped. A `Date`
  is a type error, as in props.
- `forEach()` runs its items one at a time, `pause` milliseconds apart. Each is found by its `key`, not its position, so
  the list can be another the next time. Two with the same `key` are one, so an address that's in the list twice gets
  one email. What an item returns isn't saved.
- A name is used once in a run: a second time throws, as that step would be skipped. One that's in a loop is a
  `forEach()`, or has a number in its name, if there's [no list yet](#pages-of-a-list).
- A step whose name changes in a deploy runs again. So one that returns something else than before needs another name:
  what's saved isn't checked.
- A step that's done is skipped whole: a `forEach()` doesn't look for new items once all of its own are done.

#### Pages of a list

A `forEach()` needs its whole list. What comes a page at a time, each with where the next begins, has a step for each
page, whose result is that:

```ts
importPosts: job({
  isResumed: true,
  run: async ({ steps }) => {
    let cursor: string | null = null;
    let page = 1;
    do {
      const from: string | null = cursor;
      // Saves the page's posts, and resolves to where the next page begins, or to `null` after the last
      cursor = await steps.run({ name: `page-${page}`, run: () => importPage(from) });
      page += 1;
    } while (cursor !== null);
  },
}),
```

Stopped at page 7, it starts again with the first 6 skipped, and the cursor that the 6th gave. If the app is killed
during a page, that page is imported again, so saving a post twice has to be the same as once.

#### Steps that fail

When one fails:

- What a `run()` throws ends the job, unless the job catches it, and the step runs again the next time.
- `forEach()` goes on with the other items, and throws once it has been through them: "2 of 50 failed", with the first
  one's message. The next time runs those two. Ending at the first would have one bad address keep the emails from all
  after it, at each try.
- Once the `signal` has aborted, no step or item begins, and a `pause` ends at once. The one that's running can go on
  to its end, and is saved, as the database is open until the job has ended. If it throws then, it isn't `failed` but
  `stopped`, and runs again, with `'skip'` too.

If the app is killed as a step runs, nothing says whether it did what it's for: an email may have been sent or not.
`afterCrash` says what to do with it the next time:

| `afterCrash` | The step          | For                                                               |
| ------------ | ----------------- | ----------------------------------------------------------------- |
| `'rerun'`    | Runs again        | Most work, which can be done twice. It's so unless it's given     |
| `'skip'`     | Is left `unknown` | What's worse twice than not at all: an email, or charging someone |

- For a `forEach()`, that's the one item that was running, not the rest.
- One that's `unknown` isn't an error, and the job can be `done` with it. The log and the admin say which it is, for
  someone to look into. Only "Start over" runs it again.
- A `run()` with `'skip'` resolves to `undefined` if it's `unknown`, which its type says.
- Being killed as it's shutting down, as Docker does after 10 seconds, counts as a crash here.
- It isn't "exactly once". A step that throws runs again, with `'skip'` too: if an email was accepted, but the answer
  timed out, it's sent twice.

#### How steps are kept

A step is `running`, `done`, `failed`, `stopped` or `unknown`. They're in a table of their own, `jobSteps`, with a row
for each, and for each item of a `forEach()`: as JSON in the job's row, each of thousands of emails would write all of
them again.

- A row has the job's id, the step's `name`, the item's `key`, `status`, `result`, `error` and `total`, unique by the
  first three, and goes with its job. The `key` of a step itself is `''`, as SQLite takes each `NULL` as different, so
  an item's can't be empty.
- Each is saved as `running` before it runs, and again as it ends: two small writes for each email.
- A `forEach()`'s `total` is saved as it begins: the items done before, and those left. So it's right for a list of only
  what's left, too.

Steps go with their job: they're forgotten once it's started anew, or tidied. What outlives it, such as who got the
email, or sending to new subscribers later, is for a table of the app's. The docs' example, which sends a post "to those
it wasn't sent to yet", keeps its `postDeliveries`, and goes on after a restart by selecting those with `isSent` at 0,
with `isResumed: true` and no steps.

```ts
type AfterCrash = 'rerun' | 'skip';

type Steps = {
  run: <R extends Json | void, C extends AfterCrash = 'rerun'>(options: {
    name: string;
    afterCrash?: C;
    run: () => R | Promise<R>;
  }) => Promise<C extends 'skip' ? R | undefined : R>;
  forEach: <T>(options: {
    name: string;
    items: readonly T[];
    key: (item: T) => string;
    /** Milliseconds between two items. */
    pause?: number;
    afterCrash?: AfterCrash;
    run: (item: T) => unknown;
  }) => Promise<void>;
};

type JobDefinition<P extends Json> = {
  schema?: v.GenericSchema<Any, P>;
  isResumed?: boolean;
  run: (services: JobServices & { steps: Steps; report: (report: Json) => void }, props: P) => Promise<void>;
  // `every`, `retry`, `timeout`, `context`, …
};

// `NoInfer`: `defineJobs()` takes jobs of any props, which one without a schema would take on as its own
const job = <P extends Json = undefined>(definition: JobDefinition<P>): JobDefinition<NoInfer<P>> => definition;
```

The types were tried on 2026-12-30: `props`, a step's result and an item are typed where they're used. `P` is limited to
JSON, `P extends Json`, and a schema that gives a `Date` is a type error.

## Building it

What there is to do, in order. Each part ends with `npm run flc`, trying it in the playground and a commit or more of
its own. The docs of what a part changes are in its commits. Nothing is released before the last. Tick each as it's
done.

### Before

- [x] Release what's waiting on `main`, which asks nothing of apps: 0.53.0, on 2026-12-30.

### Part 1: names and a table

The server, `server/src`:

- [x] `database/migrations/<timestamp>_jobs.ts`, listed in `migrations/index.ts`: the `jobs` table, unique by `name` and
      `props`, with the columns of part 2 too, `starts_at` and what `every` is counted from. Then generate the
      types, the server's and the playground's.
- [x] `valibot` in its `package.json`.
- [x] In `utils.ts`, the stable JSON that [props](#the-same-props) are compared by.
- [x] `jobs/define.ts`: `job()`, `defineJobs()` and their types, from the prototypes in this file.
- [x] `jobs/index.ts`, the service: `list`, `byId`, `find`, `start`, `cancel` and `destroy`, and `startJob()` with `tx`.
- [x] Running a job: once at a time, its own `signal`, `timeout`, `error` and `context`, and reporting a failure once.
- [x] `report()`, saved once a second at most, and the last one as the job ends.
- [x] As the app starts: rows left `running` or `cancelling`, 3 crashes in a row, and the props parsed again.
- [x] As it stops: the rows are changed as the signals abort, and `close()` waits for the jobs' last writes. The signals
      don't wait for the rows: a job can have a transaction open until its own aborts, which the rows then wait for.
- [x] `createTinyServer()` takes `jobs`, in place of `startJob({ job, error })`. As the app is built, it's told to leave
      the table alone, and starting a job throws.
- [x] What's running is kept on `globalThis`, by the database's file, for [dev reloads](#dev-reloads). In dev, stopping
      leaves the rows to the jobs' ends, so that one that runs on after a reload still says `running`.
- [x] Tidying deletes the jobs done for a week, but for those with `every`.

The Vite plugin, `vite`:

- [x] `src/modules/jobs.ts`, `virtual:tiny/jobs`, listed in `modules/index.ts` and declared in `client.d.ts`.
      It gives a function that reads `jobs.ts` when called, for the [import cycle](#what-to-watch-for).

The backend, `backend/src/lib`:

- [x] `jobs.ts`, public: `job` and `defineJobs`, typed with the app's services. Listed in `scripts/public.ts`, and in
      the website's `api/modules.ts`. It can't import `server/index.ts` but for types, or `jobs.ts` is an import cycle.
- [x] `Tiny.Jobs` in `index.ts`, and `jobs` in the CLI's `tiny.d.ts` and the playground's. `tiny generate bootstrap`
      copies a `jobs.ts` with none, as `tiny.d.ts` needs the file.
- [x] In `server/index.ts`: `startJob()` by name, `getJobs()`, `locals.jobs`, and `jobs` in what `getTiny()` gives.
      Not in what a job is given, `Services`: it starts another with `startJob()`.
- [x] `job-did-change`, sent to admins: in the server's `ServerEvents`, beside `user-did-change`, as the server is what
      changes the rows. Not as the app starts or stops, when no browser is connected, nor for each job it tidies.
- [x] `resources/defined/jobs/`: the resource, its queries and commands, for admins only, the list and the screen, with
      "Start again", "Cancel" and "Delete". The list has each job's props too, or those of one name look the same. Both
      refresh once the browser connects to the events again, as what a restart did to the jobs wasn't sent.

To try: a job started twice, one that throws, one that ignores its `signal`, a `timeout`, `cancel()`, `tx` committed
and rolled back, saving `emails.ts` while one runs, `kill -9` three times, and `npm run build` beside `npm run dev`.

### Part 2: schedules

- [x] `server/src/jobs/due.ts`: when a job is next due, by its `every`, its last start, a skipped run and the time zone.
      With `Temporal`, which Node 26 has, and no library: a day's `toZonedDateTime()`, from one day to the next until
      it's later than the last start. Tried on 2026-12-30 with Riga's two clock changes, weekdays and another zone.
      A run that was skipped counts though it's later than now, up to two runs ahead: further is by a wrong clock.
- [x] One timer, for whichever is due first, set again as a row changes, and in parts for more than 24.8 days. Once it
      fires, check that the job is due by the clock: started a moment early, it would be due again at once. In
      `timer.ts`: it's set again as each run ends, and waits an hour at most, as it doesn't follow a clock that's set.
- [x] `every`, with its type, and a check as the app starts. In dev, only `'start'` and starting by hand run one. A row
      is `scheduled` before its first run, and has its `startsAt` whenever it doesn't run, worked out again at each
      start. In dev, one with `'start'` that still runs in the server before a reload runs again once it has ended
      there.
- [x] `at`, with its type: a `Date`, before the year 10000. In dev it runs one too. A row that's `scheduled` with a
      `startsAt` and no `counted_from` is by an `at`: it stays at a start, and one whose job is gone fails at its time.
      So one with an interval that never ran has no `startsAt` in dev, where it would only say that it's due now. `at`
      with an `every` throws: by its type, `job()` doesn't say whether it has one.
- [x] `retry`, with its type, from a minute to a year. When it's due is worked out from `ended_at` at each start, which
      comes to the same, unless the `retry` was changed. One that was failing and is cut short as it's tried again is
      `stopped`, but still to be tried: a deploy at that moment would end it otherwise. One that failed before its job
      had a `retry` isn't tried, as that can be long ago: its `starts_at` is `null`.
- [x] Cancelling skips the next run: `counted_from` becomes when that's due, and what's later than now there is a run
      that was skipped. Of a `retry` and an `every`, the one that's due first is cancelled. In the admin, "Cancel" says
      which run that is, and the screen has "Next run" and "Skipped run".
- [x] `tiny()`, with `tidy` and `thumbnails`, in `jobs/tiny.ts` of the server, `createTinyJobs()`, which the backend's
      `tiny()` gives whether it's dev. What they need that an app's jobs aren't given is in their services by a symbol.
      The backend has `tiny()` for an app without a `jobs.ts`, not `virtual:tiny/jobs`, which would have to import it.
      `repeat()` and `TIDY_EVERY_MINUTES` went. What `tidy` can't delete fails the job, once it has done the rest.
      The `jobs.ts` that `tiny generate bootstrap` copies has them, and the playground's.
- [x] `backup` in `tiny()`, and in those two files. `s3/schedule.ts` went, and `createTinyServer()` takes `s3`, not
      `backups`. Without a bucket, the job has no `every` and no `retry`, so it has no row either until it's started by
      hand. Old backups that can't be deleted are reported, but don't fail it: the `retry` would make another backup.
      One that's cut short goes on at the next start, by `isResumed`.
- [x] `BACKUP_EVERY_HOURS` and `BACKUP_KEEP_DAYS` went from `settings.ts`, and `tiny backup` has `--keep-days`. It no
      longer knows the app's `keepDays`, which is only in `jobs.ts`: without the option it deletes no old backups, and
      with it, the number isn't checked against the job's, so a lower one deletes backups the job would keep.
- [x] The log says at each start what runs when, in which time zone, and which of tiny's are missing. No `backup` with a
      bucket is reported, but not if it's `false`. The server logs the first, only in production: in dev, each reload
      would log it again, and most don't run. The backend logs what's missing, in dev too, as that's where `jobs.ts` is
      written, and reports the last in production, as nothing is backed up in dev.
- [x] A restore changes the rows in what's swapped in, `jobs/restored.ts`, right before it is: done after, a crash
      between the two would run them. Not as it's downloaded, up to a day before, as the app runs on meanwhile: a digest
      it sends then would be sent again. The same for `--undo`. A backup from before the table has none to change. The
      server has the app's jobs as it starts, so it knows which are at a time of day, and only those get a
      `counted_from`: one with an interval would wait, not run at once. What waited for its `at` or `retry` is
      `cancelled`, not `stopped`: one that's `stopped` and was failing is tried again.
- [x] In the admin: "Start now", a time of day with the app's time zone, the list's order, and that one with an interval
      or a time of day doesn't run in dev. "Start now" is also for one that never ran, such as one that was cancelled
      before its time.
- [x] The CLI: `JOBS_FILE` in `paths.ts`, `JOBS` in `generate/edits/define.ts`, `tiny generate jobs`, which adds the
      resource and a `jobs.ts` with `...tiny()`, the one bootstrap copies. To a `jobs.ts` without `tiny()`, it adds
      that, first, so that a job of the app's by the same name stays.

To try, in a production build with a bucket of its own: a backup when it's due and by hand, one that fails and is tried
again, an app without a `jobs.ts` and one without `...tiny()`, a time that came while the app was down, and a restore
with jobs in each status.

### Part 3: going on after a restart

- [x] A migration for `job_steps`, `jobSteps` in the code, whose rows go with their job's. The `id` counts up, for the
      order a job came to its steps in, and `total` is on the row of a `forEach()` itself.
- [x] `server/src/jobs/steps.ts`: `steps.run()` and `steps.forEach()`, with `afterCrash`, `pause`, a name used twice and
      the `signal`.
- [x] `isResumed`, `waiting` as the app stops and starts, and `isContinued`. A restore stops those that are `waiting`.
      One that goes on keeps its `started_at`, which its `every` is counted from: a digest that came due meanwhile runs
      once the last one's rest has ended, and isn't lost. `is_continued` is 1 if it began with steps, whichever way it
      was started: one that keeps how far it is in a table of the app's has none. The admin shows it beside the status.
- [x] When steps are forgotten, and the report with them: starting one that's `done`, a run that's due by
      its `every`, and "Start over", `start(id, { isStartingOver: true })`.
- [x] `steps` with their `progress` in what the service gives, and `items()`. A step that was running as the app crashed
      stays `running` in its row, which `afterCrash` goes by, and is given as `stopped` while its job doesn't run.
- [x] `job-did-change` for a step, once a second at most, together with the report. The last one is always told of: by
      the event as the job ends, if there's none before that.
- [x] In the admin: the steps, the items that failed or are `unknown`, the first 50 of them, and "Start over".

To try: the `sendInvites` above with 50 made-up `@example.com` addresses, stopped with Ctrl+C, killed with `kill -9`
during an email, cancelled, and with two that throw, each then started again.

### Last

- [ ] `backend/docs/jobs.md`, listed in the README's table and the website's `docs/docs.ts`. `server.md`'s "Work that
      outlives a request" goes, or becomes a link to it, and its example uses a job by name.
- [ ] `backend/agents.md`: `startJob()` by name, and steps for a list.
- [ ] The READMEs of `server`, `vite` and `cli`, and the one `tiny generate bootstrap` copies, without the two
      variables.
- [ ] A changeset, `minor`, that begins with what an app has to do: name its jobs, copy `BACKUP_KEEP_DAYS` and
      `BACKUP_EVERY_HOURS` to a `jobs.ts` if it sets them, and rename a table of its own called `jobs` or `job_steps`.
      It also has `capitalize()`, new in `@ampatspell/tiny/utils/string`.
- [ ] A new app from `tiny generate bootstrap`, and one that's updated from the last release, both built and started.
- [ ] What was decided goes in `decisions.md`, what's left in `open.md`, and this file goes.
- [ ] Release.

## Dev reloads

Saving `thumbnails.ts` or `emails.ts` in dev has the next request open another server, and `jobs.ts` would too. Saving a
resource's `.remote.ts` or a page doesn't. A reload is a restart: as a server opens in dev, it stops the one before, as
shutting down does. That much is built (2026-12-30), in `backend/src/lib/server/_reload.ts`, and `startJob()`'s jobs are
stopped by it already. For the jobs here:

- Its timers end, its event streams too, so that browsers connect to the new one, and each running job's `signal`
  aborts.
- A job that goes on after a restart is `waiting`, and the new server runs it, with the new code, once it has ended in
  the old one. Another is `stopped`. So saving a file is a way to try it.
- Those with `every: 'start'` run again, as tiny's thumbnails do now: saving `thumbnails.ts` makes the new ones at once.
- A job that ignores its `signal` goes on in the old server, with the old code. What's running is kept on `globalThis`,
  by directory, as `opened` is in `server/src/index.ts`: so the new server doesn't start it again, nor take it for one a
  crash cut short, and can cancel it.
- Opening doesn't wait for the old server's jobs, which would hold up the page. The old database is closed once they've
  ended, 10 seconds later at the earliest, for the requests that still use it.
- Saving a file that has nothing to do with a job, such as `emails.ts`, interrupts it too. That's fine in dev.

## What to watch for

- **A restored backup has the rows too.** With production's data restored in development, or an older backup in
  production, jobs that have finished since would start again: emails sent twice, to real people. Before a restore
  is swapped in, each row in it that's `running` or `waiting` has to become `stopped`, and one that's `scheduled` by
  its `at`, or to be tried again, `cancelled`. A schedule's last run goes back in time too. One with an interval that's
  due then runs at once, but one with a time of day waits for the next such time after the restore: otherwise a backup
  from 06:00, restored at 15:00, would send the 07:00 digest again. Steps are as old as the backup too: starting such a
  job by hand does again what it did since.
- **Props, reports and steps are kept.** They're in the tables, so in backups too, and any admin sees them: no tokens or
  passwords in props, in a report, in what a step returns or in an item's `key`. Nor in an error's message, which is
  in `error`.
- **Building beside dev.** `npm run build` opens the same `.tiny` as an `npm run dev` that's running, from another
  process: it has to leave the jobs' tables alone, or it'd take the jobs running there for ones a crash cut short.
- **Import cycles.** `jobs.ts` would import `@ampatspell/tiny/server`, for `sendEmail()`, which loads `jobs.ts`. As with
  `src/tiny/server.ts`, that works only if the backend reads it when called, and the file uses what it imports inside
  its functions. `defineJobs` and `job` need a module of their own.
- **Apps that update.** Without a `jobs.ts` they go on backing up, tidying and making thumbnails, by the default. But
  `BACKUP_EVERY_HOURS` and `BACKUP_KEEP_DAYS` do nothing then, so an app that sets either needs a `jobs.ts` with those
  numbers as `every` and `keepDays` before it updates: one that keeps 90 days would be back at 30, and its first backup
  would delete all that's older. The changeset says so first.
- **An app with a `jobs` or `jobSteps` table.** The server's tables are in the app's database, so the migration that
  adds these fails there, and the app doesn't start until its own is renamed. The changeset has to say so, and that
  `tiny generate list` needs another name than `jobs`.
