// A job's named steps, which it doesn't do again once they're done: each is a row, and so is each item of a list.
import { expressionBuilder, type Kysely } from 'kysely';
import { setTimeout } from 'node:timers/promises';
import type { DB } from '../database/schema.js';
import { currentTimestamp } from '../database/sql.js';
import { messageOf } from '../errors.js';
import { logJobs } from '../log.js';
import { run } from '../utils.js';
import type { Json } from './define.js';

/**
 * What to do with a step, or an item of its list, that was running as the app crashed or was killed, so that nothing
 * says whether it did what it's for: `'rerun'` runs it again, and `'skip'` leaves it as `unknown`, for what's worse
 * twice than not at all, such as an email.
 */
export type AfterCrash = 'rerun' | 'skip';

/**
 * What a job does in steps, each by its `name`: one that's done isn't done again as the job goes on after it was cut
 * short or has failed. A name is used once in a run. Not to be called in a transaction, which it would wait for.
 */
export type Steps = {
  /**
   * Runs a step, and resolves to what it gives, which is kept as JSON: the same as before, if it's done already.
   * Rejects as `run` does, and with the `signal`'s reason once that has aborted, with nothing run.
   *
   *   const { url } = await steps.run({ name: 'export', run: () => exportList() });
   */
  run: <R extends Json | void, C extends AfterCrash = 'rerun'>(options: {
    /** Its name in the job. With another one, it's another step, and runs. */
    name: string;
    /** With `'skip'`, it resolves to `undefined` if it's `unknown`. @default 'rerun' */
    afterCrash?: C;
    /** The work, whose result is JSON, or nothing. */
    run: () => R | Promise<R>;
  }) => Promise<C extends 'skip' ? R | undefined : R>;
  /**
   * Runs a step for each of a list's items, one after another, but for those that are done already. It goes on after
   * one that fails, and rejects once it has been through them all: the next time runs those that failed.
   *
   *   await steps.forEach({ name: 'invite', items: emails, key: (email) => email, run: (email) => invite(email) });
   */
  forEach: <T>(options: {
    /** Its name in the job. With another one, it's another step, and runs for each item. */
    name: string;
    /** The list, which can be another the next time. */
    items: readonly T[];
    /** What an item is known by, such as an `id`. Two with the same are one. */
    key: (item: T) => string;
    /** How many milliseconds there are between two items. */
    pause?: number;
    /** What to do with the one item that was running. @default 'rerun' */
    afterCrash?: AfterCrash;
    /** The work for an item. What it gives isn't kept. */
    run: (item: T) => unknown;
  }) => Promise<void>;
};

export type StepsOptions = {
  db: Kysely<DB>;
  /** The job's row. */
  job: { id: string; name: string };
  /** Aborts once the job is to stop: no step begins then. */
  signal: AbortSignal;
  /** Called each time a step or an item is saved, which can be often. */
  didChange: () => void;
};

/**
 * How a step of a job, or an item of its list, is:
 *
 * - `running`: it runs now;
 * - `done`: it has finished, and isn't run again as the job goes on;
 * - `failed`: it threw, or for a list, some of its items did;
 * - `stopped`: it was cut short, as the job was to stop or the app crashed, and is run again as the job goes on, unless
 *   it's to be left as `unknown` then;
 * - `unknown`: the app crashed as it ran, so it may have done what it's for or not. `afterCrash: 'skip'` leaves it so.
 */
export type JobStepStatus = 'running' | 'done' | 'failed' | 'stopped' | 'unknown';

/** How far a step is that goes through a list. */
export type JobStepProgress = {
  /** How many items there are: those left as it last began, and those that were `done` or `unknown` by then. */
  total: number;
  /** How many are `done`. */
  done: number;
  /** How many `failed`, and haven't been run again since. */
  failed: number;
  /** How many are `unknown`. */
  unknown: number;
};

/** A step that a job has come to. */
export type JobStep = {
  /** Its name in the job. */
  name: string;
  /** How it is now. */
  status: JobStepStatus;
  /** The message of what it last threw, until it's `done`; `null` if there's none. */
  error: string | null;
  /** How far it is, for one of `steps.forEach()`; `null` for one of `steps.run()`. */
  progress: JobStepProgress | null;
};

/** An item of the list that a step goes through, which it has come to. */
export type JobStepItem = {
  /** What it's known by, from the step's `key`. */
  key: string;
  /** How it is now. */
  status: JobStepStatus;
  /** The message of what it last threw, until it's `done`; `null` if there's none. */
  error: string | null;
};

/** The `key` of a step itself, not of an item of its list. */
const STEP = '';

type StepValues = { status: JobStepStatus; result?: string | null; error?: string | null; total?: number };

/** The rows of steps and items, and their status now: one that's `running` in a job that isn't was cut short. */
const selectSteps = (db: Kysely<DB>) => {
  const eb = expressionBuilder<DB, 'jobs' | 'jobSteps'>();
  const isRunning = eb('jobs.status', 'in', ['running', 'cancelling']);
  const status = eb
    .case()
    .when(eb.and([eb('jobSteps.status', '=', 'running'), eb.not(isRunning)]))
    .then('stopped')
    .else(eb.ref('jobSteps.status'))
    .end()
    .$castTo<JobStepStatus>();
  return { status, query: db.selectFrom('jobSteps').innerJoin('jobs', 'jobs.id', 'jobSteps.jobId') };
};

/** The steps that jobs have come to, in that order, by the job's id: all of them, or only those of `jobId`. */
export const findSteps = async (db: Kysely<DB>, jobId?: string) => {
  const { query, status } = selectSteps(db);
  const found = query.$if(jobId !== undefined, (query) => query.where('jobSteps.jobId', '=', jobId!));
  const rows = await found
    .where('jobSteps.key', '=', STEP)
    .select(['jobSteps.jobId', 'jobSteps.name', 'jobSteps.error', 'jobSteps.total', status.as('status')])
    .orderBy('jobSteps.id')
    .execute();
  const counts = await found
    .where('jobSteps.key', '!=', STEP)
    .select((eb) => ['jobSteps.jobId', 'jobSteps.name', 'jobSteps.status', eb.fn.countAll<number>().as('count')])
    .groupBy(['jobSteps.jobId', 'jobSteps.name', 'jobSteps.status'])
    .execute();

  const countKey = (...parts: string[]) => JSON.stringify(parts);
  const countByKey = new Map(counts.map((row) => [countKey(row.jobId, row.name, row.status), row.count]));

  const steps = new Map<string, JobStep[]>();
  for (const { jobId, name, status, error, total } of rows) {
    const countOf = (status: JobStepStatus) => {
      return countByKey.get(countKey(jobId, name, status)) ?? 0;
    };
    const progress = run(() => {
      if (total === null) {
        return null;
      }
      return { total, done: countOf('done'), failed: countOf('failed'), unknown: countOf('unknown') };
    });
    const ofJob = steps.get(jobId) ?? [];
    ofJob.push({ name, status, error, progress });
    steps.set(jobId, ofJob);
  }
  return steps;
};

/** Which items of a step to find. */
export type JobStepItemsOptions = {
  /** The job's id. */
  id: string;
  /** The step's name. */
  step: string;
  /** Only the items with it: all without. */
  status?: JobStepStatus;
};

/** The items that a step has come to, in that order. */
export const findStepItems = async (
  db: Kysely<DB>,
  { id, step, status: only }: JobStepItemsOptions,
): Promise<JobStepItem[]> => {
  const { query, status } = selectSteps(db);
  return await query
    .where('jobSteps.jobId', '=', id)
    .where('jobSteps.name', '=', step)
    .where('jobSteps.key', '!=', STEP)
    .$if(only !== undefined, (query) => query.where(status, '=', only!))
    .select(['jobSteps.key', 'jobSteps.error', status.as('status')])
    .orderBy('jobSteps.id')
    .execute();
};

/** The items of a list by their keys, the first of those with the same one. */
const toItemsByKey = <T>(name: string, items: readonly T[], keyOf: (item: T) => string) => {
  const byKey = new Map<string, T>();
  for (const item of items) {
    const key = keyOf(item);
    if (typeof key !== 'string' || key === STEP) {
      const actual = JSON.stringify(key);
      throw new Error(`[tiny] The key of an item of step "${name}" has to be text that isn't empty, not ${actual}`);
    }
    if (!byKey.has(key)) {
      byKey.set(key, item);
    }
  }
  return byKey;
};

/** The `steps` that the job of a row is given for one run. */
export const createSteps = ({ db, job, signal, didChange }: StepsOptions): Steps => {
  /** The names used in this run. */
  const used = new Set<string>();

  /** Throws if a step `name` can't begin: as the job is to stop, or it has begun in this run. */
  const begin = (name: string) => {
    signal.throwIfAborted();
    if (typeof name !== 'string' || name === '') {
      throw new Error('[tiny] A step needs a name');
    }
    if (used.has(name)) {
      throw new Error(`[tiny] Job "${job.name}" has two steps named "${name}": the second would be skipped`);
    }
    used.add(name);
  };

  const save = async (name: string, key: string, values: StepValues) => {
    await db
      .insertInto('jobSteps')
      .values({ jobId: job.id, name, key, ...values })
      .onConflict((conflict) => {
        return conflict.columns(['jobId', 'name', 'key']).doUpdateSet({ ...values, updatedAt: currentTimestamp() });
      })
      .execute();
    didChange();
  };

  const rowsOf = (name: string) => {
    return db.selectFrom('jobSteps').selectAll().where('jobId', '=', job.id).where('name', '=', name);
  };

  /** Leaves a step, or an item, that was running as the app ended as `unknown`. */
  const leaveUnknown = async (name: string, key: string) => {
    await save(name, key, { status: 'unknown' });
    const step = run(() => {
      if (key === STEP) {
        return `step "${name}"`;
      }
      return `step "${name}" for ${JSON.stringify(key)}`;
    });
    logJobs(`${job.name} was cut short in ${step}: whether that was done is unknown, so it's skipped`);
  };

  /**
   * Runs `work`, saving that it runs, then how it ended, with what it gives as its result. Rejects as it does: it's
   * `failed` then, or `stopped` if the job is to stop, as that's likely why.
   */
  const attempt = async (name: string, key: string, work: () => Promise<string | null>) => {
    await save(name, key, { status: 'running' });
    let result;
    try {
      signal.throwIfAborted();
      result = await work();
    } catch (error) {
      if (signal.aborted) {
        await save(name, key, { status: 'stopped' });
      } else {
        await save(name, key, { status: 'failed', error: messageOf(error) });
      }
      throw error;
    }
    // If this fails, it's as if the app had crashed: it's done, but nothing says so
    await save(name, key, { status: 'done', result, error: null });
    return result;
  };

  const runStep = async (name: string, afterCrash: AfterCrash | undefined, work: () => unknown) => {
    begin(name);
    const row = await rowsOf(name).where('key', '=', STEP).executeTakeFirst();
    if (row?.status === 'done') {
      return row.result;
    }
    if (row?.status === 'running' && afterCrash === 'skip') {
      await leaveUnknown(name, STEP);
      return null;
    }
    if (row?.status === 'unknown' && afterCrash === 'skip') {
      return null;
    }
    return await attempt(name, STEP, async () => {
      return JSON.stringify(await work()) ?? null;
    });
  };

  const runSteps: Steps['run'] = async ({ name, afterCrash, run: work }) => {
    const result = await runStep(name, afterCrash, work);
    if (result === null) {
      return undefined as never;
    }
    // The first time too, so that it's the same as when it's skipped
    return JSON.parse(result) as never;
  };

  /**
   * Those of `items` that are left to do, by their keys, and how many there are with those that aren't. Forgets the
   * items that are neither, as they're gone from the list.
   */
  const prepareItems = async <T>(name: string, items: Map<string, T>, afterCrash: AfterCrash) => {
    const left = new Map(items);
    let settled = 0;
    for (const { id, key, status } of await rowsOf(name).where('key', '!=', STEP).execute()) {
      const isUnknown = afterCrash === 'skip' && (status === 'running' || status === 'unknown');
      if (isUnknown && status === 'running') {
        await leaveUnknown(name, key);
      }
      if (status === 'done' || isUnknown) {
        settled++;
        left.delete(key);
      } else if (!left.has(key)) {
        await db.deleteFrom('jobSteps').where('id', '=', id).execute();
      }
    }
    return { left, total: settled + left.size };
  };

  const forEach: Steps['forEach'] = async ({ name, items, key: keyOf, pause = 0, afterCrash = 'rerun', run: work }) => {
    begin(name);
    const step = await rowsOf(name).where('key', '=', STEP).executeTakeFirst();
    if (step?.status === 'done') {
      return;
    }
    const { left, total } = await prepareItems(name, toItemsByKey(name, items, keyOf), afterCrash);
    await save(name, STEP, { status: 'running', total });

    const errors: unknown[] = [];
    let isFirst = true;
    for (const [key, item] of left) {
      try {
        if (!isFirst && pause > 0) {
          await setTimeout(pause, undefined, { signal });
        }
        isFirst = false;
        signal.throwIfAborted();
        await attempt(name, key, async () => {
          await work(item);
          return null;
        });
      } catch (error) {
        if (signal.aborted) {
          await save(name, STEP, { status: 'stopped' });
          throw error;
        }
        errors.push(error);
      }
    }
    if (errors.length > 0) {
      const message = `${errors.length} of ${total} failed: ${messageOf(errors[0])}`;
      await save(name, STEP, { status: 'failed', error: message });
      throw new Error(message, { cause: errors[0] });
    }
    await save(name, STEP, { status: 'done', error: null });
  };

  return { run: runSteps, forEach };
};
