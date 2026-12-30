// Throws if imported on the client
import { building, dev } from '$app/env';
import { getRequestEvent } from '$app/server';
import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import {
  createTinyServer,
  logBackup,
  logJobs,
  onRestartRequest,
  paint,
  readEnvironment,
  readSettings,
  resolveLogging,
  type AuthService as ServerAuthService,
  type DatabaseService,
  type DB as ServerDB,
  type EventsService as ServerEventsService,
  type FilesService as ServerFilesService,
  type Job as ServerJob,
  type JobDefinitions,
  type JobName as ServerJobName,
  type JobsService as ServerJobsService,
  type JobTools,
  type Session as ServerSession,
  type Settings,
  type StartedJob,
  type StartJobOptions as ServerStartJobOptions,
  type TinyServer,
  type User as ServerUser,
  type UsersService as ServerUsersService,
  version,
} from '@ampatspell/tiny-server';
import path from 'node:path';
import { getJobDefinitions } from 'virtual:tiny/jobs';
import { tiny as tinyJobs } from '../jobs';
import { logging as loggingOption } from 'virtual:tiny/logging';
import { migrations } from 'virtual:tiny/migrations';
import { thumbnails } from 'virtual:tiny/thumbnails';
import { timezone } from 'virtual:tiny/timezone';
import { roles } from '../auth/roles';
import { assertErrorsHooks, onError, report } from '../_report';
import { keepOpened, stopReplaced } from './_reload';
import { createRequestLog } from './_requests';
import { assertServerHooks } from './_server';
import { SIGNALS, waitUntilOpen } from './_wait';
// `Tiny.Register`, which the app's `src/tiny/tiny.d.ts` fills in
import type {} from '../index';

/** Whether an error is a unique constraint or index failing, such as when inserting a permalink that's already used. */
export { isUniqueViolation } from '@ampatspell/tiny-server';

/** A value for a query that's logged as its label, such as `<token>` for `secret(token, 'token')`. */
export { secret } from '@ampatspell/tiny-server';

/** What adding or changing a user rejects with when its email is used. */
export { EmailTakenError } from '@ampatspell/tiny-server';

/** What signing in or up rejects with when it's tried too often: it may be again in its `seconds`. */
export { TooManyAttemptsError } from '@ampatspell/tiny-server';

/** A user, with one of the app's roles (`Tiny.Role`). */
export type User = ServerUser<Tiny.Role>;
/** The users service, `UsersService` of `@ampatspell/tiny-server`, with the app's roles (`Tiny.Role`). */
export type UsersService = ServerUsersService<Tiny.Role>;
/** The auth service, `AuthService` of `@ampatspell/tiny-server`, with the app's roles (`Tiny.Role`). */
export type AuthService = ServerAuthService<Tiny.Role>;
/** The files service, `FilesService` of `@ampatspell/tiny-server`, with the app's variants (`Tiny.Thumbnail`). */
export type FilesService = ServerFilesService<Tiny.Thumbnail>;
/**
 * The events service, `EventsService` of `@ampatspell/tiny-server`, with tiny's events and the app's (`Tiny.Events`), and
 * its roles (`Tiny.Role`).
 */
export type EventsService = ServerEventsService<Tiny.Events, Tiny.Role>;

/**
 * The jobs service, `JobsService` of `@ampatspell/tiny-server`, with the app's jobs (`Tiny.Jobs`): lists the background
 * jobs that were started and their steps, starts them again, and cancels and deletes them.
 */
export type JobsService = ServerJobsService<Tiny.Jobs>;
/** The names of the app's background jobs (`Tiny.Jobs`). */
export type JobName = ServerJobName<Tiny.Jobs>;
/** One of the app's background jobs that was started, as `getJobs()` gives it: a union by `name`, or only `N`'s. */
export type Job<N extends JobName = JobName> = ServerJob<Tiny.Jobs, N>;
/** What `startJob()` takes: the job's name, its props if it has a schema, and if any, its transaction and its time. */
export type StartJobOptions<N extends JobName = JobName> = ServerStartJobOptions<Tiny.Jobs, N>;
export type {
  InvalidJob,
  JobStatus,
  JobStep,
  JobStepItem,
  JobStepItemsOptions,
  JobStepProgress,
  JobStepStatus,
  StartedJob,
} from '@ampatspell/tiny-server';

/** What `getJobs().start(id)` rejects with when the job can't be started as it is, with the `reason`. */
export { JobNotStartedError } from '@ampatspell/tiny-server';

/** A signed-in user with their token, and how to sign in. */
export type Session = ServerSession<Tiny.Role>;
export type { SignInOptions } from '@ampatspell/tiny-server';

/** The signed-in user, and asserts on them for a remote function: who is signed in, their role, their id. */
export {
  AUTH_COOKIE,
  assertId,
  assertRole,
  assertUser,
  getSignedInUser,
  getVerifiedToken,
  type AssertResult,
} from './auth';

/** Asserts that a new item's id isn't used yet, for a remote function that adds it. */
export { assertNewId } from './ids';

/** An array field's changes: their schema for a remote function, and a handler for each. */
export { arrayChanges, handleArrayChanges, type ArrayChange, type ArrayChangesHandler } from './array';

/**
 * The app's emails, how to render one to a subject, an HTML body with its CSS inlined, and a plain-text body, and how
 * to send one, through the app's `deliverEmail`.
 */
export {
  getEmails,
  renderEmail,
  sendEmail,
  type OutgoingEmail,
  type RenderedEmail,
  type SendEmailOptions,
  type SentEmail,
} from './emails';

/** The app's `src/tiny/server.ts`, all its exports: what its server code shares, such as clients with secrets. */
export { getServer, type DeliverEmail, type DevEmails, type OnSignedUp, type SignedUp } from './_server';

/**
 * Logs an error the app's server code caught and carries on from, then gives it to the app's `onError`, from
 * `src/tiny/errors.ts`: `captureError({ message, error, context })`.
 */
export { report as captureError } from '../_report';

/**
 * An error tiny caught and logged, and the app's `onError`, exported from `src/tiny/errors.ts`, which is given each one:
 * to report it, such as to Sentry.
 */
export type { CaughtError, OnError } from '@ampatspell/tiny-server';

/** Kysely's types for an app's queries, e.g. a `where` callback: `(eb: ExpressionBuilder<DB, 'table'>) => OperandExpression<SqlBool>`. */
export type { ExpressionBuilder, OperandExpression, SqlBool } from '@ampatspell/tiny-server';

/**
 * The app's database type: its own tables and the server's, as registered in `Tiny.Register` (its `db`, from
 * `src/tiny/database.ts`), or only the server's until registered.
 */
export type TinyDB = Tiny.Register extends { db: infer DB extends ServerDB } ? DB : ServerDB;

/**
 * The services: what `getTiny()` sets up, a request has on `event.locals`, and a background job is given. The first
 * two have the jobs service too, `jobs`.
 */
// `jobs` can't be in it: a job's `run` is typed by this, and the service by `Tiny.Jobs`, which is made of those jobs. One
// that used it would be typed by itself, which `job()` fails to compile with
export type Services = {
  /** The database service (`.tiny/database.sqlite`), migrated; typed with the app's tables. */
  database: DatabaseService<TinyDB>;
  /** Files (`.tiny/files`). */
  files: FilesService;
  /** Adds, finds, changes and authenticates users. */
  users: UsersService;
  /** Signs users up, in and out, as JWTs: a remote `command` keeps the token, in a cookie. */
  auth: AuthService;
  /**
   * Pushes events to the browsers connected to this process: to a user, to everyone with a role, or to everyone. Each
   * browser connects to `/_public/events`.
   */
  events: EventsService;
};

declare global {
  // SvelteKit's way of typing `event.locals`
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace App {
    /** The services, from `getTiny()`'s `handle`. */
    interface Locals extends Services {
      /** Lists the background jobs that were started, starts them again, and cancels and deletes them. */
      jobs: JobsService;
    }
  }
}

/** What `getTiny()` returns: SvelteKit's hooks and the services they set up. */
export type Tiny = Services & {
  /** Lists the background jobs that were started, starts them again, and cancels and deletes them. */
  jobs: JobsService;
  /**
   * The backend's server hook: puts the database, files, users, auth, events and jobs services on
   * `event.locals.database`, `event.locals.files`, `event.locals.users`, `event.locals.auth`, `event.locals.events` and
   * `event.locals.jobs`. Compose with your own hooks using `sequence()`, before those that use it. It also logs each
   * request, with `tiny({ logging })`'s `http`: those before it aren't timed.
   */
  handle: Handle;
  /**
   * The backend's server error hook: logs unknown errors and remote functions' invalid arguments with the request
   * they failed, gives them to the app's `onError`, and leaves the client SvelteKit's defaults. Export it as
   * `handleError`, or call it from your own.
   */
  handleError: HandleServerError;
  /** Runs one of the app's jobs in the background: as `startJob()`. */
  startJob: <N extends JobName>(options: StartJobOptions<N>) => Promise<StartedJob>;
};

/**
 * What a background job is given: the services, a `signal` that aborts once it's to stop, `report()`, which says how
 * it's doing, and `steps`, which it doesn't do again once they're done. For a function that a job calls.
 */
export type JobServices = Services & JobTools;

/**
 * The app's database (Kysely, typed with its tables), for the request being handled: call it in a remote function, a
 * `load` or a `+server.ts` handler. Elsewhere on the server, `(await getTiny()).database.db`.
 */
// Typed explicitly: an inferred type would be fixed to the server's tables when the package is built
export const getDatabase = (): DatabaseService<TinyDB>['db'] => {
  return getRequestEvent().locals.database.db;
};

/** The files service, for the request being handled: as `getDatabase()`. */
export const getFiles = (): FilesService => {
  return getRequestEvent().locals.files;
};

/** The users service, for the request being handled: as `getDatabase()`. */
export const getUsers = (): UsersService => {
  return getRequestEvent().locals.users;
};

/**
 * The auth service, for the request being handled: as `getDatabase()`. It makes and checks tokens; a remote `command`
 * sets and clears their cookie.
 */
export const getAuth = (): AuthService => {
  return getRequestEvent().locals.auth;
};

/**
 * The events service, for the request being handled: as `getDatabase()`. A background job is given it; elsewhere on the
 * server, `(await getTiny()).events`:
 *
 *   getEvents().sendToRole('admin', 'order-paid', { id });
 */
export const getEvents = (): EventsService => {
  return getRequestEvent().locals.events;
};

/**
 * The jobs service, for the request being handled: as `getDatabase()`. Elsewhere on the server,
 * `(await getTiny()).jobs`:
 *
 *   const job = await getJobs().find({ name: 'sendPost', props: { id } });
 *   job?.status;
 */
export const getJobs = (): JobsService => {
  return getRequestEvent().locals.jobs;
};

/**
 * Runs one of the app's background jobs, defined in `src/tiny/jobs.ts`, by its name and props, anywhere on the server:
 *
 *   const { id, status } = await startJob({ name: 'sendPost', props: { id: post.id } });
 *
 * Resolves once it has started, not once it has ended, to its `id` and what came of it. A job with the same name and
 * props is the same job, and runs once at a time: starting one that's running does nothing, and its `status` is
 * `running`. In a transaction, give it as `tx`: the job starts once that's committed. With `at`, a `Date`, it's
 * `scheduled`, and runs then. Rejects if the job's schema turns the props down.
 */
export const startJob = async <N extends JobName>(options: StartJobOptions<N>) => {
  const opened = await getTiny();
  return opened.startJob(options);
};

let tiny: Promise<Tiny> | undefined;

/**
 * The backend's server side, the app's only one: every call resolves to the same `Tiny`. The first opens the database
 * and runs pending migrations. Call it in `src/hooks.server.ts`:
 *
 *   const tiny = await getTiny();
 *   export const handle = tiny.handle; // or sequence(tiny.handle, …)
 *   export const handleError = tiny.handleError;
 *
 * Requests have the database as `event.locals.database` (`locals.database` in a `load` or
 * action); elsewhere on the server, `const { database } = await getTiny()`.
 */
export const getTiny = (): Promise<Tiny> => {
  tiny ??= open().catch((error: unknown) => {
    // Let a later call try again (e.g. after a failed migration is fixed)
    tiny = undefined;
    throw error;
  });
  return tiny;
};

/**
 * Vite's intro, for tiny: how long opening took, then the package's version and where the data is.
 *
 *   Tiny ready in 12 ms
 *   ➜  @ampatspell/tiny v0.0.1
 *   ➜  Local: /path/to/app/.tiny
 */
const logIntro = (milliseconds: number, directory: string) => {
  const title = paint(['bold', 'green'], 'Tiny');
  const elapsed = paint('bold', String(Math.round(milliseconds)));
  const lines = [
    '',
    `  ${title} ${paint('dim', 'ready in')} ${elapsed} ${paint('dim', 'ms')}`,
    `  ${paint('green', '➜')}  ${paint('bold', '@ampatspell/tiny')} ${paint('cyan', `v${version}`)}`,
    `  ${paint('green', '➜')}  ${paint('bold', 'Local:')} ${paint('cyan', directory)}`,
    '',
  ];
  console.log(lines.join('\n'));
};

/** Logs which of tiny's own jobs `definitions`, the app's, are without: not those it turned off, which are `false`. */
const logMissingJobs = (definitions: JobDefinitions) => {
  const missing = Object.keys(tinyJobs()).filter((name) => !Object.hasOwn(definitions, name));
  if (missing.length > 0) {
    logJobs(`src/tiny/jobs.ts is without tiny's own ${missing.join(', ')}: add ...tiny(), which can turn them off too`);
  }
};

/**
 * Logs whether the app is backed up to S3, and where to. With a bucket, but without tiny's `backup` job among
 * `definitions`, that's reported, unless it's turned off: a mistake that can lose data.
 */
const logBackups = ({ s3 }: Settings, { backup }: JobDefinitions) => {
  if (!s3) {
    logBackup("not backing up to S3: S3_ENDPOINT and the bucket's other variables aren't set");
  } else if (backup) {
    logBackup(`backing up to S3: ${s3.endpoint}/${s3.bucket}/${s3.prefix}`);
  } else if (backup === false) {
    logBackup('not backing up to S3: src/tiny/jobs.ts turns the backup job off');
  } else {
    const error = new Error("The bucket's variables are set, but src/tiny/jobs.ts has no backup job: add ...tiny()");
    report({ message: "The app isn't backed up to S3", error });
  }
};

/** How long the app's own has to end, once the database is closed, when it restarts for `tiny restore`. */
const EXIT_AFTER_MS = 10 * 1000;

/**
 * Stops `server` once the app is asked to shut down, and closes it once adapter-node has handled the last request. It
 * waits for every connection to close first, which open event streams would hold up until its `SHUTDOWN_TIMEOUT`. Not in
 * dev, where Vite ends the process, and a reload opens another server in the same one: that stops this one. Also shuts
 * the app down once `tiny restore` asks for that.
 */
const closeOnShutdown = (directory: string, server: Pick<TinyServer, 'stop' | 'close'>) => {
  if (dev) {
    keepOpened(server);
    return;
  }
  for (const signal of SIGNALS) {
    process.once(signal, () => {
      server.stop();
      // Node doesn't exit by itself on a signal that's listened to. With no listener but this one, removed by now, such
      // as before adapter-node listens, nothing else would end the process
      if (process.listenerCount(signal) === 0) {
        process.kill(process.pid, signal);
      }
    });
  }
  let isRestarting = false;
  // adapter-node's own event
  process.once('sveltekit:shutdown', () => {
    server
      .close()
      .catch((error: unknown) => {
        report({ message: 'Closing the database failed', error });
      })
      .finally(() => {
        if (isRestarting) {
          // The process ends by itself, unless something of the app's keeps it alive. Docker, which would kill it then,
          // hasn't asked for this
          setTimeout(() => process.exit(0), EXIT_AFTER_MS).unref();
        }
      });
  });
  // `tiny restore` has a backup ready, which is swapped in as the app starts: what runs the app starts it again
  onRestartRequest(directory, () => {
    logBackup('shutting down, for `tiny restore` to swap its data in at the next start');
    isRestarting = true;
    process.kill(process.pid, 'SIGTERM');
  });
};

const open = async (): Promise<Tiny> => {
  const started = performance.now();
  // Before anything opens: a hook that isn't a function would fail only once it's called
  assertServerHooks();
  assertErrorsHooks();
  // The app's root in dev (Vite's root), wherever `node build` runs in production
  const root = path.resolve('.');
  const directory = path.join(root, '.tiny');
  // Where it's built is where it's developed too, unless that's an image, which has no `.env`
  const settings = readSettings(readEnvironment(root, { dotenv: dev || building }));
  // In dev the log is read where it's written: naming the local time zone leaves out its offset
  const localTimeZone = dev ? Temporal.Now.timeZoneId() : undefined;
  // From `tiny({ logging })` in the app's Vite config
  const logging = resolveLogging(loggingOption);
  // From `src/tiny/jobs.ts`, or only tiny's own without it
  const jobDefinitions = (getJobDefinitions() ?? tinyJobs()) as Tiny.Jobs;
  // The app's tables are registered from its own migrations' types (`tiny types`)
  const openServer = () => {
    return createTinyServer<TinyDB, Tiny.Role, Tiny.Events, Tiny.Jobs>({
      directory,
      migrations,
      // `S3_…`: in dev, the `backup` job is only started by hand
      s3: settings.s3,
      // From `src/tiny/thumbnails.ts`
      thumbnails,
      // From `src/tiny/roles.ts`, the default ones included
      roles,
      jobs: jobDefinitions,
      logging,
      // From `tiny({ timezone })` in the app's Vite config
      timezone: timezone ?? localTimeZone,
      // From `src/tiny/errors.ts`
      onError,
      // What `tiny restore` has ready is swapped in here, but not as the app is built
      restores: !building,
      isDev: dev,
      isBuilding: building,
    });
  };
  // In dev, the one open before a reload
  stopReplaced();
  // In dev, and as it's built, whoever runs it sees the error
  const isWaiting = settings.waitOnError && !dev && !building;
  const server = await (isWaiting ? waitUntilOpen(directory, openServer) : openServer());

  closeOnShutdown(directory, server);
  logIntro(performance.now() - started, directory);
  if (!building) {
    logMissingJobs(jobDefinitions);
  }
  if (!dev && !building) {
    logBackups(settings, jobDefinitions);
  }

  const { database, files, users, auth, events, jobs, startJob } = server;
  const { logRequest, noteFailure } = createRequestLog(logging.http);

  const handle: Handle = ({ event, resolve }) => {
    event.locals.database = database;
    event.locals.files = files;
    event.locals.users = users;
    event.locals.auth = auth;
    event.locals.events = events;
    event.locals.jobs = jobs;
    return logRequest(event, () => resolve(event));
  };

  const handleError: HandleServerError = (caught) => {
    noteFailure(caught);
    const { event } = caught;
    const request = `${event.request.method} ${event.url.pathname}`;
    if (caught.kind === 'unknown') {
      report({ message: `${request} failed`, error: caught.error, context: { request } });
    } else if (caught.kind === 'validation') {
      const remote = caught.remote?.name ?? 'Remote function';
      report({
        message: `${request}: ${remote} was given invalid arguments`,
        error: caught.issues,
        context: { request, remote },
      });
    }
    // App errors (`error()`) and the framework's (404s, …) are expected: not logged. Nothing returned: the client
    // gets SvelteKit's defaults, `'Internal Error'` for an unknown error.
  };

  return {
    handle,
    handleError,
    database,
    files,
    users,
    auth,
    events,
    jobs,
    startJob,
  };
};
