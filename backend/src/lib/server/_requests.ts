// Logging of the requests the app handles: `tiny({ logging: { http } })`.
import '$app/server';
import { createLog, formatDuration, paint } from '@ampatspell/tiny-server';
import { isHttpError, isRedirect, type RequestEvent } from '@sveltejs/kit';
import type { HandleServerError } from '@sveltejs/kit/hooks';

type Caught = Parameters<HandleServerError>[0];

/** The health route's id, as it's in the app's routes too: it's asked every few seconds, and reports its failures. */
const HEALTH_ROUTE = '/_public/health';

/** A remote function's request, `/_app/remote/<hash>/<name>`, and a prerendered one's argument after it. */
const REMOTE_PATH = /\/remote\/[^/]+\/(?<name>[^/]+)(?<argument>\/.+)?$/;

/** The kind of remote function `request` calls: SvelteKit doesn't tell, but its client calls each in its own way. */
const remoteKind = (request: Request, hasArgument: boolean) => {
  const { method, headers } = request;
  if (method === 'GET') {
    if (headers.get('accept')?.includes('text/event-stream')) {
      return 'query.live';
    }
    // A query's argument is in its query string. A prerendered function without one looks like a query
    return hasArgument ? 'prerender' : 'query';
  }
  if (!headers.get('content-type')?.startsWith('application/json')) {
    return 'form';
  }
  return headers.has('x-sveltekit-pathname') ? 'command' : 'query.batch';
};

/**
 * What `event` asks for, without its query string, as a query's argument is in it: `GET /about`, or a remote function's
 * kind and name, `query getCurrentUser`.
 */
const describeRequest = ({ request, url, isRemoteRequest }: RequestEvent) => {
  if (isRemoteRequest) {
    // Not `url`, which may be the page it was called from
    const groups = REMOTE_PATH.exec(new URL(request.url).pathname)?.groups;
    if (groups) {
      return `${remoteKind(request, groups.argument !== undefined)} ${paint('bold', groups.name)}`;
    }
  }
  return `${request.method} ${paint('bold', url.pathname)}`;
};

/** The status an error given to `handleError` stands for. */
const caughtStatus = (caught: Caught) => {
  return caught.kind === 'unknown' ? 500 : caught.error.status;
};

/** The status SvelteKit responds with when `handle` throws `error`. */
const thrownStatus = (error: unknown) => {
  return isRedirect(error) || isHttpError(error) ? error.status : 500;
};

const formatStatus = (status: number) => {
  if (status >= 500) {
    return paint('red', String(status));
  }
  return status >= 400 ? paint('yellow', String(status)) : String(status);
};

/** Logs each request once it's responded to, if `enabled`: how long that took, what it asked for and its status. */
export const createRequestLog = (enabled: boolean) => {
  const log = createLog('http', 'blue', enabled);
  /** The remote functions' requests that failed, with the status: they're responded to with a 200 all the same. */
  const failures = new WeakMap<Request, number>();

  const noteFailure = (caught: Caught) => {
    const { request, isRemoteRequest } = caught.event;
    if (enabled && isRemoteRequest) {
      // Several may fail in one, such as queries refreshed by a command: the worst is logged
      failures.set(request, Math.max(caughtStatus(caught), failures.get(request) ?? 0));
    }
  };

  const logRequest = async (event: RequestEvent, respond: () => Response | Promise<Response>) => {
    if (!enabled || event.route.id === HEALTH_ROUTE) {
      return await respond();
    }
    const started = performance.now();
    const write = (status: number) => {
      const duration = formatDuration(performance.now() - started);
      const mark = status >= 500 ? paint('red', '✗') : ' ';
      log(`${duration} ${mark} ${describeRequest(event)} ${formatStatus(status)}`);
    };
    try {
      const response = await respond();
      write(failures.get(event.request) ?? response.status);
      return response;
    } catch (error) {
      write(thrownStatus(error));
      throw error;
    }
  };

  return {
    /** Notes that a remote function's request failed, from `handleError`: its response doesn't tell. */
    noteFailure,

    /** Responds to `event` with `respond`, and logs it. A stream is logged as it opens, not once it ends. */
    logRequest,
  };
};
