// Background jobs: a row for each name and props in the database, and running the ones that are started.
import { AsyncLocalStorage } from 'node:async_hooks';
import { expressionBuilder, type Selectable, type Transaction } from 'kysely';
import { parse, safeParse, type InferInput } from 'valibot';
import type { DatabaseService } from '../database/index.js';
import type { DB } from '../database/schema.js';
import {
  currentTimestamp,
  nowToTimestamp,
  serverTablesOf,
  timestampAgo,
  toInstant,
  toTimestamp,
} from '../database/sql.js';
import { createReport, messageOf, type OnError } from '../errors.js';
import type { ServerEvents } from '../events/index.js';
import { createId } from '../id.js';
import type { TinyServices } from '../index.js';
import { logJobs } from '../log.js';
import { toLogTime, withTimestamp } from '../timestamps.js';
import { run, toStableJson, type Any } from '../utils.js';
import type { JobDefinition, JobEvery, JobInterval, JobTime, Json } from './define.js';
import {
  addDuration,
  describeDuration,
  describeEvery,
  isAt,
  isEvery,
  isInterval,
  isLater,
  isToCome,
  isWait,
  nextDue,
  toLaterTimestamp,
  toMilliseconds,
} from './due.js';
import { updateProps } from './props.js';
import { createReporter } from './report.js';
import {
  createSteps,
  findStepItems,
  findSteps,
  type JobStepItemsOptions,
  type JobStep,
  type JobStepItem,
} from './steps.js';
import { createRunning } from './running.js';
import { createTimer } from './timer.js';
import { withTools, type TinyTools } from './tiny.js';

/** Jobs by name, as `defineJobs()` gives them. */
export type JobDefinitions = Record<string, JobDefinition<Any, Any>>;

/** The names of the jobs `J`. */
export type JobName<J extends JobDefinitions = JobDefinitions> = keyof J & string;

/** The props of `J`'s job `N`, as its schema gives them: `undefined` for one without a schema. */
export type JobProps<J extends JobDefinitions, N extends JobName<J>> = Parameters<J[N]['run']>[1];

/** The props `J`'s job `N` is started with, as its schema takes them: one with a default can be left out. */
export type JobPropsInput<J extends JobDefinitions, N extends JobName<J>> = InferInput<NonNullable<J[N]['schema']>>;

/** Thrown when a job that's kept can't be started again as it is, for `reason`: it can only be deleted. */
export class JobNotStartedError extends Error {
  constructor(
    readonly job: string,
    readonly reason: string,
  ) {
    super(`[tiny] Job "${job}" can't be started: ${reason}`);
    this.name = 'JobNotStartedError';
  }
}

/** The statuses of a job that hasn't ended. */
const ACTIVE = ['running', 'cancelling'] as const;

/**
 * How a job is:
 *
 * - `scheduled`: it's to run at the `at` it was started with, or for the first time by its `every`;
 * - `running`: it runs now;
 * - `cancelling`: it was asked to stop, and still runs;
 * - `cancelled`: it has ended after that, or its next run was cancelled;
 * - `waiting`: it was cut short, or started, as the app was shutting down, and goes on as that starts: it `isResumed`;
 * - `stopped`: it was cut short, or started, as the app was shutting down, and doesn't go on by itself;
 * - `done`: it has finished;
 * - `failed`: it threw.
 */
export type JobStatus =
  'scheduled' | 'running' | 'cancelling' | 'cancelled' | 'waiting' | 'stopped' | 'done' | 'failed';

/** What's kept of a job, besides its name and props. */
export type JobRow = {
  /** From `createId()`: it stays the same each time the job is started. */
  id: string;
  /** How it is now. */
  status: JobStatus;
  /** The message of what it last threw, until it's `done`; `null` if there's none. */
  error: string | null;
  /**
   * What it last gave `report()`, up to a second late as it runs; `null` if nothing since it last began. One that goes
   * on from its steps keeps it until it gives another.
   */
  report: Json;
  /** Whether it last began with steps to go on from, which it skips if they're done, not from its beginning. */
  isContinued: boolean;
  /** When it runs by itself, by its definition; `null` if it doesn't. */
  every: JobEvery | null;
  /**
   * When it's to run, by its `at`, `every` or `retry`, in UTC, as `2026-12-30 00:45:58`. `null` if it runs now, or
   * isn't due at a time.
   */
  startsAt: string | null;
  /** The run by its `every` that `cancel()` skipped, while that's to come, written as `startsAt`; `null` if none. */
  skippedAt: string | null;
  /**
   * When it was last started, in UTC, as `2026-12-30 00:45:58`; `null` if it wasn't yet. One that goes on as the app
   * starts keeps when it was before.
   */
  startedAt: string | null;
  /** When it last ended; `null` if it hasn't yet, or runs now. */
  endedAt: string | null;
  /** The steps it has come to, in that order: none for a job without any, or once it's to begin from its beginning. */
  steps: JobStep[];
};

/** One of the jobs `J`: a union by `name`, or only `N`'s. */
export type Job<J extends JobDefinitions = JobDefinitions, N extends JobName<J> = JobName<J>> = {
  [K in N]: JobRow & {
    /** Whether the app still has the job, and its schema takes the props. */
    isValid: true;
    /** The job's name. */
    name: K;
    /** What it's about, as its schema gives it. */
    props: JobProps<J, K>;
  };
}[N];

/** A job the app no longer has, or whose props its schema turns down now. */
export type InvalidJob = JobRow & {
  /** Whether the app still has the job, and its schema takes the props. */
  isValid: false;
  /** The name it was started by. */
  name: string;
  /** Its props as they were kept. */
  props: Json;
};

/** What a job is found by: its name and props, which one without a schema leaves out. */
export type JobKey<J extends JobDefinitions, N extends JobName<J>> =
  undefined extends JobPropsInput<J, N>
    ? {
        /** The job's name. */
        name: N;
        /** What it's about: none without a schema, and its default if that has one. */
        props?: JobPropsInput<J, N>;
      }
    : { /** The job's name. */ name: N; /** What it's about. */ props: JobPropsInput<J, N> };

/** What `startJob()` takes: which job, and the transaction it's started in, if any. */
export type StartJobOptions<J extends JobDefinitions, N extends JobName<J>> = JobKey<J, N> & {
  // What `N` is inferred from: it can't be from `JobKey`, which depends on it
  name: N;
  /**
   * The transaction this is called in: the job then starts once that's committed, and doesn't if it's rolled back. It
   * has to be given there, as without it `await startJob()` waits for the transaction, which waits for it.
   */
  tx?: Transaction<Any>;
  /**
   * When it's to run: until then it's `scheduled`, over restarts too. If the app is down at the time, it runs as that
   * starts again. Now, if it has passed, or without it. Not for a job with an `every`.
   */
  at?: Date;
};

/** What came of starting a job. */
export type StartedJob = {
  /** The job's id. */
  id: string;
  /**
   * `started`: it runs, or will once the transaction is committed. `scheduled`: it will at its `at`, which replaces the
   * one it had. `running`: it was running already, so nothing was started. `stopping`: the app is shutting down, so
   * it runs once that starts again if it `isResumed`, and else it's `stopped`.
   */
  status: 'started' | 'scheduled' | 'running' | 'stopping';
};

/** Starts one of the jobs `J`, by its name and props. */
export type StartJob<J extends JobDefinitions = JobDefinitions> = <N extends JobName<J>>(
  options: StartJobOptions<J, N>,
) => Promise<StartedJob>;

/** The jobs service. `J`: the app's jobs. */
export type JobsService<J extends JobDefinitions = JobDefinitions> = {
  /**
   * All jobs that were started and aren't deleted, and those with an interval or a time of day, which are there before
   * their first run too. Those with an `every` are first, then all others. Among each, those running are first, then
   * those `scheduled`, the next one to run first, then the rest, the one started last first.
   */
  list: () => Promise<(Job<J> | InvalidJob)[]>;
  /** The job with `id`, or `undefined` if there is none. */
  byId: (id: string) => Promise<Job<J> | InvalidJob | undefined>;
  /** The job with a name and props, or `undefined` if there is none. Rejects if its schema turns them down. */
  find: <N extends JobName<J>>(key: JobKey<J, N> & { name: N }) => Promise<Job<J, N> | InvalidJob | undefined>;
  /**
   * The items that a step of `steps.forEach()` has come to, in that order: `items({ id, step: 'invite' })`, or only
   * those with a `status`, such as the `failed` ones. None if there's no such job or step.
   */
  items: (options: JobStepItemsOptions) => Promise<JobStepItem[]>;
  /**
   * Starts the job with `id` again, with the props it has. It goes on from its steps, unless it's `done`: with
   * `isStartingOver`, it forgets them first, and does again what it has done already. Resolves to `undefined` if there
   * is none. Rejects with a `JobNotStartedError` if the app no longer has it, or its schema turns the props down now.
   */
  start: (id: string, options?: { isStartingOver?: boolean }) => Promise<StartedJob | undefined>;
  /**
   * Asks the job with `id` to stop, by its `signal`, if it runs: it's `cancelling` until it has ended. Else cancels its
   * next run, and it's `cancelled` at once: by its `at` or `retry`, or the next one by its `every`, but not those after
   * it. Resolves to whether there was anything to cancel: it may have ended just before, or have been asked already,
   * and only one run by its `every` is skipped, until that has passed.
   */
  cancel: (id: string) => Promise<boolean>;
  /** Deletes the job with `id`, unless it's running, or runs by its `every`. Resolves to whether it did. */
  destroy: (id: string) => Promise<boolean>;
};

export type JobsOptions<J extends JobDefinitions> = {
  /** The app's jobs and tiny's own, by name. */
  jobs: J;
  /** What each job is given, besides its `signal`, `report()` and `steps`. */
  services: TinyServices<Any, Any, Any>;
  /** Whether it's development, where Ctrl+C ends the process: a job that's cut short by that isn't taken for a crash. */
  isDev: boolean;
  /**
   * Whether the app is being built, which can be beside one that runs, with the same database: nothing is changed in it
   * then, and no job can be started.
   */
  isBuilding: boolean;
  /** The app's time zone, such as `Europe/Riga`, which an `every` at a time of day is in. */
  timezone: string;
  /** Called with what a job throws, once it's logged: not again until it has worked. */
  onError?: OnError;
  /** What tiny's own jobs are given besides. */
  tools: Omit<TinyTools, 'tidyJobs'>;
};

type Row = Selectable<DB['jobs']>;

/** What a row is found by. */
type RowKey = { id: string; startsAt?: string; status?: 'waiting' } | Pick<Row, 'name' | 'props'>;

/** How a run ended, unless it was cancelled meanwhile. */
type Outcome =
  | { status: 'done' }
  // `isReported`: as its `timeout` was up, which can be long before it ended
  | { status: 'failed'; error: unknown; isReported: boolean }
  // Cut short
  | { status: 'stopped' | 'waiting' };

/** How long a job that's `done` stays in the list, from when it ended. */
const KEEP_DONE_DAYS = 7;

/** The longest that a timer takes: one set for longer fires at once. */
const MAX_TIMER_MS = 2 ** 31 - 1;

/** How many times in a row the app can crash while a job runs, until the job has failed. */
const MAX_CRASHES = 3;

/** The `error` of a row whose job ran at each of the last crashes. */
const CRASHED = `The app crashed ${MAX_CRASHES} times in a row while it ran`;

/** Whether the job of `row` crashed the app too often to run again by itself: it'd never stay up. */
const isCrashing = ({ status, crashes }: Row) => {
  return status === 'failed' && crashes >= MAX_CRASHES;
};

/** Whether a run of the job of `row` was skipped that's still to come. */
const isSkipping = ({ countedFrom }: Row) => {
  return countedFrom !== null && isToCome(toInstant(countedFrom));
};

/**
 * Whether the job of `row` is `scheduled` as it was started with an `at`, if its job has no interval or time of day:
 * one that had one hasn't a `startsAt`, or has a `countedFrom` too.
 */
const isStartedAt = ({ status, startsAt, countedFrom }: Row) => {
  return status === 'scheduled' && startsAt !== null && countedFrom === null;
};

/** The `error` of a row whose props have become those of another. */
const DUPLICATE = 'Its props are the same as those of another one now, which changed later';

/** What's kept as the props of a job without any. */
const NO_PROPS = toStableJson(undefined);

const checkJobs = (jobs: Record<string, JobDefinition<Any, Any>>) => {
  for (const [name, { every, schema, timeout, retry }] of Object.entries(jobs)) {
    if (every !== undefined && !isEvery(every)) {
      throw new Error(
        `[tiny] The every of job "${name}" has to be such as { hours: 24 } or { minutes: 15 }, ` +
          `from a minute to a year, { day: '07:00' }, { monday: '07:00' } or 'start', not ${JSON.stringify(every)}`,
      );
    }
    if (every !== undefined && schema) {
      throw new Error(`[tiny] Job "${name}" can't have both an every and a schema: it runs by itself, without props`);
    }
    if (retry && !isWait(retry)) {
      throw new Error(
        `[tiny] The retry of job "${name}" has to be such as { hours: 1 } or { minutes: 5 }, ` +
          `from a minute to a year, not ${JSON.stringify(retry)}`,
      );
    }
    if (!timeout) {
      continue;
    }
    const milliseconds = toMilliseconds(timeout);
    const isValid = milliseconds > 0 && milliseconds <= MAX_TIMER_MS;
    if (!isValid) {
      throw new Error(
        `[tiny] The timeout of job "${name}" has to be such as { minutes: 5 } or { hours: 1 }, up to 24 days, ` +
          `not ${JSON.stringify(timeout)}`,
      );
    }
  }
};

/** The jobs service, over the database service (migrated: the server's `jobs` table), and `startJob()`. */
export const createJobs = <T extends DB, J extends JobDefinitions>(
  database: DatabaseService<T>,
  options: JobsOptions<J>,
) => {
  const jobs: JobDefinitions = options.jobs;
  checkJobs(jobs);
  const db = serverTablesOf(database);
  const report = createReport(options.onError);
  /** Aborts as the app shuts down. */
  const stopping = new AbortController();
  const running = createRunning(database.file);
  /** The names of the jobs with an `every`. */
  const repeated: string[] = [];
  /** The jobs whose `every` is an interval or a time of day, by name. */
  const timed = new Map<string, JobInterval | JobTime>();
  for (const [name, { every }] of Object.entries(jobs)) {
    if (every !== undefined) {
      repeated.push(name);
    }
    if (every !== undefined && every !== 'start') {
      timed.set(name, every);
    }
  }

  /** The names of the jobs that go on as the app starts, if they were cut short. */
  const resumed = Object.keys(jobs).filter((name) => jobs[name]!.isResumed);

  /** What the job `name` is once it's cut short as the app stops. */
  const cutShortStatusOf = (name: string) => {
    if (resumed.includes(name)) {
      return 'waiting';
    }
    return 'stopped';
  };

  /** `cutShortStatusOf()` for an update of the rows of many jobs. */
  const cutShortStatus = () => {
    const eb = expressionBuilder<DB, 'jobs'>();
    return eb.case().when('name', 'in', resumed).then('waiting').else('stopped').end();
  };

  /** Throws as the app is built, for what changes the jobs. */
  const assertNotBuilding = () => {
    if (options.isBuilding) {
      throw new Error("[tiny] Jobs can't be started, cancelled or deleted as the app is built");
    }
  };

  /** Tells the admins that a job has changed, given its row as it is now: without a `status` once it's deleted. */
  const sendDidChange = ({ id, name, status }: Pick<Row, 'id' | 'name'> & { status?: string }) => {
    const data: ServerEvents['job-did-change'] = { id, name, status: status as JobStatus | undefined };
    options.services.events.sendToRole('admin', 'job-did-change', data);
  };

  const definitionOf = (name: string): JobDefinition<Any, Any> | undefined => {
    // Its own only, not such as `toString`
    if (Object.hasOwn(jobs, name)) {
      return jobs[name];
    }
  };

  /** What's kept as the props of the job `name`: JSON, `null` if it has none. Throws if its schema turns them down. */
  const toPropsText = (name: string, props: unknown) => {
    const definition = definitionOf(name);
    if (!definition) {
      throw new Error(`[tiny] There's no job "${name}" in jobs.ts`);
    }
    if (!definition.schema) {
      if (props !== undefined) {
        throw new Error(`[tiny] Job "${name}" has no schema, so it takes no props`);
      }
      return NO_PROPS;
    }
    return toStableJson(parse(definition.schema, props));
  };

  /** The props of a row as its job's schema gives them now, or as they were kept if it turns them down or is gone. */
  const parseProps = (row: Row): { isValid: true; props: Any } | { isValid: false; props: Json } => {
    const definition = definitionOf(row.name);
    const props = JSON.parse(row.props) as Json;
    if (definition?.schema) {
      const parsed = safeParse(definition.schema, props);
      if (parsed.success) {
        return { isValid: true, props: parsed.output };
      }
    } else if (definition && props === null) {
      return { isValid: true, props: undefined };
    }
    return { isValid: false, props };
  };

  const toJob = (row: Row, steps: JobStep[] = []) => {
    const definition = definitionOf(row.name);
    const { id, name, error, startsAt, startedAt, endedAt } = row;
    const skippedAt = run(() => {
      if (!isSkipping(row)) {
        return null;
      }
      return row.countedFrom;
    });
    const report = run(() => {
      if (row.report === null) {
        return null;
      }
      return JSON.parse(row.report) as Json;
    });
    const every = run(() => {
      // One with props is from before the job had it
      if (!definition?.every || row.props !== NO_PROPS) {
        return null;
      }
      return definition.every;
    });
    const job: JobRow = {
      id,
      status: row.status as JobStatus,
      error,
      report,
      isContinued: row.isContinued === 1,
      every,
      startsAt,
      skippedAt,
      startedAt,
      endedAt,
      steps,
    };
    return { ...job, name, ...parseProps(row) } as Job<J> | InvalidJob;
  };

  const list = async () => {
    const rows = await db
      .selectFrom('jobs')
      .selectAll()
      // A `case`: without any, SQLite takes the condition alone for the number of a column
      .orderBy((eb) => eb.case().when(isRepeated()).then(0).else(1).end())
      .orderBy((eb) => eb('status', 'in', ACTIVE), 'desc')
      .orderBy((eb) => eb('status', '=', 'scheduled'), 'desc')
      .orderBy((eb) => eb.case().when('status', '=', 'scheduled').then(eb.ref('startsAt')).end())
      .orderBy('startedAt', 'desc')
      .orderBy('name')
      .orderBy('props')
      .execute();
    const steps = await findSteps(db);
    return rows.map((row) => toJob(row, steps.get(row.id)));
  };

  const getRow = (id: string) => {
    return db.selectFrom('jobs').selectAll().where('id', '=', id).executeTakeFirst();
  };

  /** `row` as the service gives it. */
  const load = async (row: Row) => {
    const steps = await findSteps(db, row.id);
    return toJob(row, steps.get(row.id));
  };

  const byId = async (id: string) => {
    const row = await getRow(id);
    if (!row) {
      return;
    }
    return await load(row);
  };

  const find = async <N extends JobName<J>>(key: JobKey<J, N> & { name: N }) => {
    const row = await db
      .selectFrom('jobs')
      .selectAll()
      .where('name', '=', key.name)
      .where('props', '=', toPropsText(key.name, key.props))
      .executeTakeFirst();
    if (!row) {
      return;
    }
    // Its name is the one that's asked for
    return (await load(row)) as Job<J, N> | InvalidJob;
  };

  const items = (options: JobStepItemsOptions) => {
    return findStepItems(db, options);
  };

  /** What the failure of the job of `row` is reported with, besides its name: what its `context` gives. */
  const contextOf = (row: Row) => {
    const { isValid, props } = parseProps(row);
    const context = definitionOf(row.name)?.context;
    if (!isValid || !context) {
      return;
    }
    try {
      return context(props);
    } catch (error) {
      report({ message: `The context of job "${row.name}" failed`, error });
    }
  };

  /**
   * Reports that a job failed, given its `row` from before it ran: only logs it if that has an error, as the job was
   * failing already, which was reported then.
   */
  const reportFailure = (row: Row, error: unknown) => {
    if (row.error === null) {
      report({ message: `Job "${row.name}" failed`, error, context: contextOf(row) });
    } else {
      console.error(withTimestamp(`[tiny] Job "${row.name}" failed again`), error);
    }
  };

  /**
   * Aborts the signal it returns once the job of `row` has run for its `timeout`, and reports that then, as a job that
   * ignores its signal may not end: unless `asked`, the signal that it's asked to stop by, has aborted before. `clear()`
   * is for once it has ended.
   */
  const startTimeout = (row: Row, asked: AbortSignal) => {
    const controller = new AbortController();
    const timeout = definitionOf(row.name)?.timeout;
    if (!timeout) {
      return { signal: controller.signal, clear: () => {} };
    }
    const onTimeout = () => {
      if (asked.aborted) {
        return;
      }
      const error = new Error(`It didn't end in ${describeDuration(timeout)}, its timeout`);
      reportFailure(row, error);
      controller.abort(error);
    };
    const timer = setTimeout(onTimeout, toMilliseconds(timeout)).unref();
    return { signal: controller.signal, clear: () => clearTimeout(timer) };
  };

  /** Whether a row is that of a job with an `every`: not one that has props, from before the job had it. */
  const isRepeated = () => {
    const eb = expressionBuilder<DB, 'jobs'>();
    return eb.and([eb('name', 'in', repeated), eb('props', '=', NO_PROPS)]);
  };

  /** Whether the job `name` runs as the app starts, by its `every`. */
  const isAtStart = (name: string) => {
    return definitionOf(name)?.every === 'start';
  };

  /** The interval or time of day of a row's job, if it has one. */
  const timedOf = ({ name, props }: Row) => {
    if (props === NO_PROPS) {
      return timed.get(name);
    }
  };

  /** When the job of `row` is next due by its `every`, if it is. */
  const dueByEvery = (row: Row) => {
    const { startedAt, countedFrom } = row;
    const every = timedOf(row);
    if (!every) {
      return;
    }
    const { timezone } = options;
    return nextDue({ every, startedAt, countedFrom, timezone, now: Temporal.Now.instant() });
  };

  /**
   * When the job of `row` is tried again by its `retry`, if it is: as it failed, or was failing and then cut short as
   * it was tried again.
   */
  const dueByRetry = ({ name, status, error, endedAt }: Row) => {
    const retry = definitionOf(name)?.retry;
    const isFailing = status === 'failed' || (status === 'stopped' && error !== null);
    if (!retry || !isFailing || endedAt === null) {
      return;
    }
    const now = Temporal.Now.instant();
    const ended = toInstant(endedAt);
    if (isLater(ended, now)) {
      // By a clock that was wrong
      return addDuration(now, retry);
    }
    return addDuration(ended, retry);
  };

  /**
   * What a row's `startsAt` is while its job doesn't run: when it's next due by its `every` or its `retry`, whichever
   * is first. `null` if it isn't, if it crashed the app too often, or if it's `waiting`, as it then goes on first.
   */
  const startsAtOf = (row: Row) => {
    if (isCrashing(row) || row.status === 'waiting') {
      return null;
    }
    const [first] = [dueByEvery(row), dueByRetry(row)]
      .filter((due) => due !== undefined)
      .sort(Temporal.Instant.compare);
    if (!first) {
      return null;
    }
    return toTimestamp(first);
  };

  /** Whether the next run of the job of `row` is by its `retry`, not by its `every`. */
  const isDueByRetry = (row: Row) => {
    const retry = dueByRetry(row);
    // Not one that failed before it had its `retry`, which `schedule()` leaves to its `every`
    if (!retry || toTimestamp(retry) !== row.startsAt) {
      return false;
    }
    const every = dueByEvery(row);
    return !every || isLater(every, retry);
  };

  const saveReport = (id: string, json: string) => {
    return db
      .updateTable('jobs')
      .set({ report: json, updatedAt: currentTimestamp() })
      .where('id', '=', id)
      .returning(['id', 'name', 'status'])
      .executeTakeFirst();
  };

  /** Tells the admins that a step of the job of `row` has changed, or its report, whose `json` is saved first. */
  const didProgress = async ({ id, name }: Row, json: string | undefined) => {
    try {
      const row = await run(() => {
        if (json === undefined) {
          // As it is now: it may be `cancelling`
          return getRow(id);
        }
        return saveReport(id, json);
      });
      if (row) {
        sendDidChange(row);
      }
    } catch (error) {
      report({ message: `Saving how job "${name}" is doing failed`, error });
    }
  };

  /** Runs the job of `row`, unless `asked`, the signal that it's asked to stop by, has aborted already. */
  const runJob = async (row: Row, asked: AbortSignal): Promise<Outcome> => {
    const cutShort: Outcome = { status: cutShortStatusOf(row.name) };
    if (asked.aborted) {
      return cutShort;
    }
    const timeout = startTimeout(row, asked);
    const reporter = createReporter((json) => didProgress(row, json));
    /** How it ended: as `outcome`, unless it was cut short, as one that returns then may have more to do. */
    const unlessCutShort = (outcome: Outcome): Outcome => {
      if (timeout.signal.aborted) {
        return { status: 'failed', error: timeout.signal.reason, isReported: true };
      }
      if (stopping.signal.aborted) {
        return cutShort;
      }
      return outcome;
    };
    try {
      const { isValid, props } = parseProps(row);
      const definition = definitionOf(row.name);
      if (!isValid || !definition) {
        throw new Error("The app no longer has it, or its schema doesn't take its props");
      }
      const signal = AbortSignal.any([asked, timeout.signal]);
      const services = withTools(options.services, { ...options.tools, tidyJobs: tidy });
      const steps = createSteps({ db, job: row, signal, didChange: reporter.didChange });
      await definition.run({ ...services, signal, report: reporter.report, steps }, props);
      return unlessCutShort({ status: 'done' });
    } catch (error) {
      return unlessCutShort({ status: 'failed', error, isReported: false });
    } finally {
      timeout.clear();
      await reporter.end();
    }
  };

  /** Saves how a run ended: `cancelled`, whichever way it did, if it was asked to stop meanwhile. */
  const saveOutcome = async (row: Row, outcome: Outcome) => {
    // As the row is once that's saved
    const after = { ...row, crashes: 0, endedAt: nowToTimestamp() };
    // One statement, so that a cancel can't come between checking for it and saving
    const ended = await db
      .updateTable('jobs')
      .set((eb) => {
        const isCancelled = eb('status', '=', 'cancelling');
        const error = run(() => {
          if (outcome.status === 'done') {
            return eb.val(null);
          }
          if (outcome.status === 'failed') {
            return eb.val(messageOf(outcome.error));
          }
          // One that's cut short keeps why it failed before
          return eb.ref('error');
        });
        return {
          status: eb.case().when(isCancelled).then('cancelled').else(outcome.status).end(),
          error: eb.case().when(isCancelled).then(eb.ref('error')).else(error).end(),
          // It has ended, whichever way: the app didn't crash
          crashes: 0,
          startsAt: eb
            .case()
            .when(isCancelled)
            .then(startsAtOf({ ...after, status: 'cancelled' }))
            .else(startsAtOf({ ...after, status: outcome.status }))
            .end(),
          // What its `retry` is counted from
          endedAt: after.endedAt,
          updatedAt: currentTimestamp(),
        };
      })
      .where('id', '=', row.id)
      // `stopped` or `waiting` by `stop()`, if it was shutting down as the job ended
      .where('status', 'in', [...ACTIVE, 'stopped', 'waiting'])
      .returning(['id', 'name', 'status'])
      .executeTakeFirst();
    if (ended) {
      sendDidChange(ended);
    }
    if (ended?.status === 'failed' && outcome.status === 'failed' && !outcome.isReported) {
      reportFailure(row, outcome.error);
    }
    if (ended?.status === 'done' && row.error !== null) {
      logJobs(`${row.name} works again`);
    }
  };

  /**
   * Runs the job with `id` if its row says that it's `running`: not if it was started in a transaction that's rolled
   * back since, which the query for the row waits for.
   */
  const runStarted = async (id: string, controller: AbortController) => {
    try {
      const row = await getRow(id);
      if (!row || !ACTIVE.some((status) => status === row.status)) {
        return;
      }
      // Here, as one that's started in a transaction hasn't changed until that's committed
      sendDidChange(row);
      if (row.status === 'cancelling') {
        controller.abort();
      }
      const signal = AbortSignal.any([stopping.signal, controller.signal]);
      await saveOutcome(row, await runJob(row, signal));
      checkDue();
    } catch (error) {
      report({ message: 'Running a job failed', error, context: { jobId: id } });
    }
  };

  /**
   * Forgets the steps of a job that's `done`, as its next run isn't the rest of the last one, or of any that begins
   * `anew`. Before the row changes, in the same transaction: nothing says that it was `done` after that.
   */
  const forgetSteps = async (tx: Transaction<DB>, key: RowKey, { isAnew }: { isAnew: boolean }) => {
    const ids = tx
      .selectFrom('jobs')
      .select('id')
      .where((eb) => eb.and(key))
      .where('status', 'not in', ACTIVE)
      .$if(!isAnew, (query) => query.where('status', '=', 'done'));
    await tx.deleteFrom('jobSteps').where('jobId', 'in', ids).execute();
  };

  /** What a row is set to as the job `name` is started: `waiting` or `stopped` if the app is shutting down. */
  const startedValues = (name: string) => {
    const status = cutShortStatusOf(name);
    if (stopping.signal.aborted && status === 'waiting') {
      // Started now, as it keeps that once it runs
      return {
        status,
        startsAt: null,
        startedAt: currentTimestamp(),
        endedAt: null,
        updatedAt: currentTimestamp(),
      };
    }
    if (stopping.signal.aborted) {
      return { status, updatedAt: currentTimestamp() };
    }
    return {
      status: 'running',
      startsAt: null,
      startedAt: currentTimestamp(),
      endedAt: null,
      updatedAt: currentTimestamp(),
    };
  };

  /**
   * `values` for a row that's there already, whose steps are forgotten by now if they're to be. A job that has any is
   * continued. One that has none begins from its beginning, so without its last report too.
   */
  const withContinued = <V extends { status: string }>(values: V) => {
    if (values.status !== 'running') {
      return values;
    }
    const eb = expressionBuilder<DB, 'jobs'>();
    const steps = eb.selectFrom('jobSteps').select('jobSteps.id').whereRef('jobSteps.jobId', '=', 'jobs.id');
    return {
      ...values,
      report: eb.case().when(eb.exists(steps)).then(eb.ref('jobs.report')).else(null).end(),
      isContinued: eb.case().when(eb.exists(steps)).then(1).else(0).end(),
    };
  };

  /** Tells the admins that the job with `id` is scheduled, and has the timer set for it: once that's committed. */
  const didSchedule = (id: string) => {
    queue(async () => {
      try {
        const row = await getRow(id);
        if (row) {
          sendDidChange(row);
        }
      } catch (error) {
        report({ message: 'Telling the admins of a scheduled job failed', error });
      }
    });
    checkDue();
  };

  /** Runs the job with `id`, whose row was just set to `values`, or has it wait for its time. */
  const didStart = (id: string, { status }: { status: string }): StartedJob => {
    if (status === 'stopped' || status === 'waiting') {
      return { id, status: 'stopping' };
    }
    if (status === 'scheduled') {
      didSchedule(id);
      return { id, status: 'scheduled' };
    }
    running.add(id, (controller) => runStarted(id, controller));
    return { id, status: 'started' };
  };

  /** What a row is set to as the job `name` is started `at` a time: as without one, if that has passed. */
  const valuesAt = (name: string, at: Date) => {
    if (!isAt(at)) {
      throw new Error(`[tiny] The at of job "${name}" has to be a Date, before the year 10000, not ${String(at)}`);
    }
    if (repeated.includes(name)) {
      throw new Error(`[tiny] Job "${name}" can't be started with an at: it has an every`);
    }
    const startsAt = toLaterTimestamp(at);
    if (startsAt === undefined) {
      return startedValues(name);
    }
    // As the app shuts down too: it's for the next start. What the last run left stays until the next one, but for its
    // steps if it was `done`
    return { status: 'scheduled', startsAt, countedFrom: null, updatedAt: currentTimestamp() };
  };

  /** Runs `cb` in `tx`, or in a transaction of its own without one. */
  const inTransaction = <T>(tx: Transaction<DB> | undefined, cb: (tx: Transaction<DB>) => Promise<T>) => {
    if (tx) {
      return cb(tx);
    }
    return db.transaction().execute(cb);
  };

  /** Starts a job as `startJob()` does. With `isAnew`, from its beginning, however its last run ended. */
  const startByName = async <N extends JobName<J>>(
    { name, props, tx, at }: StartJobOptions<J, N>,
    { isAnew }: { isAnew: boolean },
  ): Promise<StartedJob> => {
    assertNotBuilding();
    const key = { name, props: toPropsText(name, props) };
    const values = run(() => {
      if (at !== undefined) {
        return valuesAt(name, at);
      }
      return startedValues(name);
    });
    const { id, isStarted } = await inTransaction(tx, async (tx) => {
      await forgetSteps(tx, key, { isAnew });
      const started = await tx
        .insertInto('jobs')
        .values({ id: createId(), ...key, ...values })
        .onConflict((conflict) => {
          return conflict
            .columns(['name', 'props'])
            .doUpdateSet(withContinued(values))
            .where('jobs.status', 'not in', ACTIVE);
        })
        .returning('id')
        .executeTakeFirst();
      if (started) {
        return { id: started.id, isStarted: true };
      }
      const { id } = await tx
        .selectFrom('jobs')
        .select('id')
        .where('name', '=', key.name)
        .where('props', '=', key.props)
        .executeTakeFirstOrThrow();
      return { id, isStarted: false };
    });
    if (isStarted) {
      return didStart(id, values);
    }
    return { id, status: 'running' };
  };

  const startJob: StartJob<J> = (options) => {
    return startByName(options, { isAnew: false });
  };

  /**
   * Sets the row with `key` to `values`, unless its job runs, and resolves to whether it did. With `isAnew`, the job
   * begins from its beginning, however its last run ended.
   */
  const startRow = async (
    key: RowKey & { id: string },
    values: Pick<ReturnType<typeof startedValues>, 'status' | 'updatedAt'>,
    { isAnew }: { isAnew: boolean },
  ) => {
    const started = await db.transaction().execute(async (tx) => {
      await forgetSteps(tx, key, { isAnew });
      return await tx
        .updateTable('jobs')
        .set(withContinued(values))
        .where((eb) => eb.and(key))
        .where('status', 'not in', ACTIVE)
        .returning('id')
        .executeTakeFirst();
    });
    return started !== undefined;
  };

  /** Whether another row has the props of `job` as they come out now: `recover()` left it with its own. */
  const isDuplicate = async ({ id, name, props }: Pick<Job<J>, 'id' | 'name' | 'props'>) => {
    const other = await db
      .selectFrom('jobs')
      .select('id')
      .where('name', '=', name)
      .where('props', '=', toStableJson(props))
      .where('id', '!=', id)
      .executeTakeFirst();
    return other !== undefined;
  };

  const start: JobsService<J>['start'] = async (id, { isStartingOver = false } = {}) => {
    assertNotBuilding();
    const job = await byId(id);
    if (!job) {
      return;
    }
    if (!job.isValid) {
      const reason = run(() => {
        if (definitionOf(job.name)) {
          return 'Its schema no longer takes its props';
        }
        return "It's no longer in jobs.ts";
      });
      throw new JobNotStartedError(job.name, reason);
    }
    if (await isDuplicate(job)) {
      throw new JobNotStartedError(job.name, DUPLICATE);
    }
    const values = startedValues(job.name);
    if (await startRow({ id }, values, { isAnew: isStartingOver })) {
      return didStart(id, values);
    }
    return { id, status: 'running' };
  };

  /** What a row is set to as its job is cancelled: `undefined` if there's nothing to cancel. */
  const cancelledValues = (row: Row) => {
    if (row.status === 'running') {
      return { status: 'cancelling' };
    }
    const cancelled = { ...row, status: 'cancelled' };
    if (row.status === 'waiting') {
      // Going on with it: one with an `every` still runs when that's due
      return { status: 'cancelled', startsAt: startsAtOf(cancelled) };
    }
    if (row.startsAt === null) {
      return;
    }
    const every = dueByEvery(row);
    if (!every || isDueByRetry(row)) {
      // By its `at` or its `retry`: one with an `every` still runs when that's due
      return { status: 'cancelled', startsAt: startsAtOf(cancelled) };
    }
    if (isSkipping(row)) {
      return;
    }
    const now = Temporal.Now.instant();
    const countedFrom = run(() => {
      // In dev it can be long overdue, and so can the one after it
      if (isLater(now, every)) {
        return toTimestamp(now);
      }
      return toTimestamp(every);
    });
    return { status: 'cancelled', countedFrom, startsAt: startsAtOf({ ...cancelled, countedFrom }) };
  };

  const cancel = async (id: string) => {
    assertNotBuilding();
    // So that it doesn't start or end in between
    const changed = await db.transaction().execute(async (tx) => {
      const row = await tx.selectFrom('jobs').selectAll().where('id', '=', id).executeTakeFirst();
      if (!row) {
        return;
      }
      const values = cancelledValues(row);
      if (!values) {
        return;
      }
      await forgetSteps(tx, { id }, { isAnew: false });
      return await tx
        .updateTable('jobs')
        .set({ ...values, updatedAt: currentTimestamp() })
        .where('id', '=', id)
        .returning(['id', 'name', 'status'])
        .executeTakeFirstOrThrow();
    });
    if (!changed) {
      return false;
    }
    sendDidChange(changed);
    if (changed.status === 'cancelling') {
      running.abort(id);
    }
    return true;
  };

  const destroy = async (id: string) => {
    assertNotBuilding();
    const row = await db
      .deleteFrom('jobs')
      .where('id', '=', id)
      .where('status', 'not in', ACTIVE)
      // It'd be gone from the list, and not run until the app starts again
      .where((eb) => eb.not(isRepeated()))
      .returning(['id', 'name'])
      .executeTakeFirst();
    if (!row) {
      return false;
    }
    sendDidChange(row);
    return true;
  };

  /**
   * Ends the rows of jobs that were cut short, as the app ended before they did: those `cancelling` are `cancelled`,
   * and the others `waiting` or `stopped`, or `failed` if it's a crash too many. Not of those that still run in the
   * server before a reload.
   */
  const endCutShort = async () => {
    const ended = { endedAt: currentTimestamp(), updatedAt: currentTimestamp() };
    const alive = running.ids();
    const rows = await db.transaction().execute(async (tx) => {
      await tx
        .updateTable('jobs')
        .set({ status: 'cancelled', crashes: 0, ...ended })
        .where('status', '=', 'cancelling')
        .where('id', 'not in', alive)
        .execute();
      // Those that had `isResumed` as they were cut short. One that's gone fails as it's started
      const others = Object.keys(jobs).filter((name) => !resumed.includes(name));
      await tx
        .updateTable('jobs')
        .set({ status: 'stopped', updatedAt: currentTimestamp() })
        .where('status', '=', 'waiting')
        .where('name', 'in', others)
        .execute();
      const update = tx.updateTable('jobs').where('status', '=', 'running').where('id', 'not in', alive).returningAll();
      if (options.isDev) {
        return await update.set({ status: cutShortStatus(), ...ended }).execute();
      }
      return await update
        .set((eb) => {
          const crashes = eb('crashes', '+', 1);
          const isTooMany = eb(crashes, '>=', MAX_CRASHES);
          return {
            status: eb.case().when(isTooMany).then('failed').else(cutShortStatus()).end(),
            error: eb.case().when(isTooMany).then(CRASHED).else(eb.ref('error')).end(),
            crashes,
            ...ended,
          };
        })
        .execute();
    });
    for (const row of rows) {
      if (row.status === 'failed') {
        // Even if it was failing already, as this is worse: it's only run again if it's started
        report({ message: `Job "${row.name}" failed`, error: new Error(CRASHED), context: contextOf(row) });
      } else if (row.status === 'stopped') {
        logJobs(`${row.name} was cut short as the app ended: it's stopped`);
      }
    }
  };

  /** Saves each row's props as its schema gives them now. Those that are another's then have `failed`. */
  const parsePropsAgain = async () => {
    const duplicates = await db.transaction().execute(async (tx) => {
      const rows = await tx.selectFrom('jobs').selectAll().execute();
      const { changed, duplicates } = updateProps(rows, (row) => {
        const { isValid, props } = parseProps(row);
        if (isValid) {
          return toStableJson(props);
        }
      });
      // First out of the way, as two rows can trade theirs, and no two can have the same meanwhile
      for (const { id } of changed) {
        await tx.updateTable('jobs').set({ props: id }).where('id', '=', id).execute();
      }
      // Not `updatedAt`, which says which of two is kept
      for (const { id, props } of changed) {
        await tx.updateTable('jobs').set({ props }).where('id', '=', id).execute();
      }
      // The others were reported at a start before
      const found = duplicates.filter((row) => row.error !== DUPLICATE);
      for (const { id } of found) {
        await forgetSteps(tx, { id }, { isAnew: false });
        await tx
          .updateTable('jobs')
          .set({ status: 'failed', error: DUPLICATE, startsAt: null })
          .where('id', '=', id)
          .execute();
      }
      return found;
    });
    for (const row of duplicates) {
      report({ message: `Job "${row.name}" failed`, error: new Error(DUPLICATE), context: contextOf(row) });
    }
  };

  /**
   * Has a row for each job with an interval or a time of day, and works out when each is next due, as well as those to
   * be tried again: anew at each start, as the `every`, the `retry` or the time zone may have changed. One that has
   * lost its `every` or `retry` isn't due any more. Those started with an `at` stay as they are: if such a job is gone,
   * it fails at its time.
   */
  const schedule = async () => {
    const now = nowToTimestamp();
    await db.transaction().execute(async (tx) => {
      for (const name of timed.keys()) {
        await tx
          .insertInto('jobs')
          .values({ id: createId(), name, props: NO_PROPS, status: 'scheduled' })
          .onConflict((conflict) => conflict.columns(['name', 'props']).doNothing())
          .execute();
      }
      const rows = await tx
        .selectFrom('jobs')
        .selectAll()
        .where((eb) => {
          return eb.or([
            eb('name', 'in', [...timed.keys()]),
            eb('status', '=', 'scheduled'),
            eb('startsAt', 'is not', null),
            eb('countedFrom', 'is not', null),
            // Which may have been tried again as it was cut short
            eb.and([eb('status', '=', 'stopped'), eb('error', 'is not', null)]),
          ]);
        })
        // Those that still run in the server before a reload have it as they end
        .where('status', 'not in', ACTIVE)
        .execute();
      for (const row of rows) {
        const every = timedOf(row);
        if (!every && isStartedAt(row)) {
          continue;
        }
        if (!every && row.status === 'scheduled') {
          await tx.deleteFrom('jobs').where('id', '=', row.id).execute();
          continue;
        }
        const countedFrom = run(() => {
          // At a time of day, it's first due after the app has it: not at once, as one with an interval is
          if (every && !isInterval(every) && row.countedFrom === null) {
            return now;
          }
          if (every) {
            return row.countedFrom;
          }
          return null;
        });
        const startsAt = run(() => {
          if (row.status === 'failed' && row.startsAt === null) {
            // It failed before it had its `retry`, which can be long ago: only its `every` runs it
            return startsAtOf({ ...row, countedFrom, endedAt: null });
          }
          return startsAtOf({ ...row, countedFrom });
        });
        await tx.updateTable('jobs').set({ startsAt, countedFrom }).where('id', '=', row.id).execute();
      }
    });
  };

  /**
   * Logs when each job with an `every` runs. Not in dev, where each reload would log it again.
   */
  const logSchedule = async () => {
    if (options.isDev || repeated.length === 0) {
      return;
    }
    const rows = await db.selectFrom('jobs').selectAll().where(isRepeated()).execute();
    for (const name of repeated) {
      const every = describeEvery(jobs[name]!.every!, options.timezone);
      const row = rows.find((row) => row.name === name);
      if (row && isCrashing(row)) {
        logJobs(
          `${name} only runs once it's started by hand: the app crashed ${MAX_CRASHES} times in a row while it ran`,
        );
      } else if (!row || row.startsAt === null) {
        logJobs(`${name} runs ${every}`);
      } else if (isToCome(toInstant(row.startsAt))) {
        logJobs(`${name} runs ${every}, next at ${toLogTime(toInstant(row.startsAt))}`);
      } else {
        logJobs(`${name} runs ${every}, and is due now`);
      }
    }
  };

  /** Brings the rows in line with what runs and with the app's jobs, before any is started. */
  const recover = async () => {
    if (options.isBuilding) {
      return;
    }
    await database.quietly(async () => {
      await endCutShort();
      try {
        await parsePropsAgain();
      } catch (error) {
        // None was changed: the app can do without
        report({ message: "Parsing the jobs' props again failed", error });
      }
      try {
        await schedule();
        await logSchedule();
      } catch (error) {
        report({ message: 'Working out when the jobs are next due failed', error });
      }
    });
  };

  /** Starts the jobs that are due, and sets the timer for the one that's due next. */
  const startDue = async () => {
    const rows = await database.quietly(() => {
      return db
        .selectFrom('jobs')
        .selectAll()
        .where('startsAt', 'is not', null)
        .where('status', 'not in', ACTIVE)
        .orderBy('startsAt')
        .$narrowType<{ startsAt: string }>()
        .execute();
    });
    for (const row of rows) {
      const { id, startsAt } = row;
      const at = toInstant(startsAt);
      // By the clock, as a timer can be a little early: started then, it'd be due again at once
      if (isToCome(at)) {
        timer.set(at);
        return;
      }
      const values = startedValues(row.name);
      if (values.status !== 'running') {
        return;
      }
      // By its `every`, it isn't the rest of the last run: today's digest goes to those who got yesterday's too
      const isAnew = timedOf(row) !== undefined && !isDueByRetry(row);
      // With its `startsAt`, as it may have been started by hand meanwhile, and have ended
      if (await startRow({ id, startsAt }, values, { isAnew })) {
        didStart(id, values);
      }
    }
  };

  /** Resolves once what's `queue()`d is done. */
  let queued = Promise.resolve();

  /** Calls what it's given in the context of now: not in that of a request whose job has ended, for those after it. */
  const runOutside = AsyncLocalStorage.snapshot();

  /** Calls `start`, which starts jobs and handles its own errors, after those before: not once the app shuts down. */
  const queue = (start: () => Promise<void>) => {
    const unlessStopping = async () => {
      if (!stopping.signal.aborted) {
        await start();
      }
    };
    runOutside(() => {
      queued = queued.then(unlessStopping);
    });
  };

  /** Starts the jobs that are due. */
  const checkDue = () => {
    if (options.isBuilding) {
      return;
    }
    queue(async () => {
      try {
        await startDue();
      } catch (error) {
        report({ message: 'Starting the jobs that are due failed, and is tried again in a minute', error });
        timer.set(Temporal.Now.instant().add({ minutes: 1 }));
      }
    });
  };

  const timer = createTimer(checkDue);

  /**
   * Has the `waiting` job of `row` go on with its last run, which is still the one it was started for: its `every` is
   * counted from when that was. So one that's due by then runs once this has ended, and isn't lost.
   */
  const goOn = async ({ id, name }: Row) => {
    if (stopping.signal.aborted) {
      return;
    }
    const values = { status: 'running', startsAt: null, endedAt: null, updatedAt: currentTimestamp() };
    if (await startRow({ id, status: 'waiting' }, values, { isAnew: false })) {
      logJobs(`${name} goes on, as the app ended before it did`);
      didStart(id, values);
    }
  };

  /**
   * Has the jobs that are `waiting` go on, but for those whose `every` is `'start'`: `startAtStart()` does that, or
   * they'd run twice.
   */
  const goOnAll = async () => {
    try {
      const rows = await db.selectFrom('jobs').selectAll().where('status', '=', 'waiting').execute();
      for (const row of rows) {
        if (!isAtStart(row.name) || row.props !== NO_PROPS) {
          await goOn(row);
        }
      }
    } catch (error) {
      report({ message: 'Going on with the jobs that were cut short failed', error });
    }
  };

  /**
   * Starts the job `name`, whose `every` is `'start'`, unless it crashed the app too often. One that's `waiting` goes
   * on with its last run instead.
   */
  const startAtStart = async (name: JobName<J>) => {
    try {
      const row = await db
        .selectFrom('jobs')
        .selectAll()
        .where('name', '=', name)
        .where('props', '=', NO_PROPS)
        .executeTakeFirst();
      if (row && isCrashing(row)) {
        return;
      }
      if (row && running.ids().includes(row.id)) {
        // In dev, in the server before a reload, which is about to stop it: once it has. It may never end
        void running.endedById(row.id).then(() => queue(() => startAtStart(name)));
        return;
      }
      if (row?.status === 'waiting') {
        await goOn(row);
        return;
      }
      await startByName({ name } as StartJobOptions<J, JobName<J>>, { isAnew: true });
    } catch (error) {
      report({ message: `Starting job "${name}" failed`, error });
    }
  };

  /**
   * Has the jobs that have just ended in the server before a reload run by what this one has: that one said when
   * they're next due by its own `every` and `retry`, which the reload may have changed.
   */
  const goOnAfterReload = async () => {
    try {
      await schedule();
    } catch (error) {
      report({ message: 'Working out when the jobs are next due failed', error });
    }
    await goOnAll();
  };

  /**
   * Starts the jobs that are `waiting`, and those whose `every` is `'start'`, and from now on those that are due: once
   * the app is ready.
   */
  const begin = () => {
    if (options.isBuilding) {
      return;
    }
    for (const name of repeated) {
      if (isAtStart(name)) {
        queue(() => startAtStart(name as JobName<J>));
      }
    }
    queue(goOnAll);
    // In dev, those that still run in the server before a reload, which is about to stop them: once it has
    for (const id of running.ids()) {
      void running.endedById(id).then(() => {
        queue(goOnAfterReload);
        checkDue();
      });
    }
    checkDue();
  };

  /**
   * Has the rows of the jobs that run say `waiting` or `stopped`, and those jobs stop, by their `signal`. The rows
   * aren't left for as they end: one that ignores its `signal` may be killed before that, which would be taken for a
   * crash. One that ends in time still has how it did saved. In dev they are left: no crash is counted, and a job can
   * run on after a reload, which the new server then sees by its row.
   */
  const stopRunning = async () => {
    if (options.isBuilding || options.isDev) {
      stopping.abort();
      return;
    }
    try {
      const updated = db
        .updateTable('jobs')
        .set({ status: cutShortStatus(), crashes: 0, endedAt: currentTimestamp(), updatedAt: currentTimestamp() })
        .where('status', '=', 'running')
        .execute();
      // Not once that's done: a job can have a transaction open until its signal aborts, which the update waits for
      stopping.abort();
      await updated;
    } catch (error) {
      report({ message: 'Stopping the jobs failed', error });
    }
  };

  /**
   * Deletes the jobs that have been `done` for a week, and resolves to how many. Those that failed, or were stopped or
   * cancelled, stay, until they're started again or deleted, and those with an `every`.
   */
  const tidy = async () => {
    const query = db
      .deleteFrom('jobs')
      .where('status', '=', 'done')
      .where((eb) => eb.not(isRepeated()))
      .where('endedAt', '<', timestampAgo(KEEP_DONE_DAYS, 'days'));
    const { numDeletedRows } = await database.quietly(() => query.executeTakeFirstOrThrow());
    const deleted = Number(numDeletedRows);
    if (deleted > 0) {
      logJobs(`deleted ${deleted} job(s) done over ${KEEP_DONE_DAYS} days ago`);
    }
    return deleted;
  };

  let stopped: Promise<void> | undefined;

  /** Stops the jobs that run. None is started from then on. */
  const stop = () => {
    timer.stop();
    stopped ??= stopRunning();
  };

  /** Stops the jobs that run, and resolves once they have ended and all is saved: the database can be closed then. */
  const close = async () => {
    stop();
    await stopped;
    await queued;
    await running.ended();
  };

  const service: JobsService<J> = {
    list,
    byId,
    find,
    items,
    start,
    cancel,
    destroy,
  };

  return {
    service,
    startJob,
    recover,
    begin,
    stop,
    close,
  };
};
