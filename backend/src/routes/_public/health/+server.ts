import { logLine } from '@ampatspell/tiny-server';
import type { RequestHandler } from './$types';
import { report } from '#lib/_report.js';

/** Whether the last check failed: a failure is reported once, not at each check, which come every few seconds. */
let isFailing = false;

/**
 * Whether the app works, for what runs it, such as Docker's healthcheck: a 200 if the database can be read, else a 503.
 * Only that, so it doesn't fail with the app's own pages, or a service it uses.
 */
export const GET: RequestHandler = ({ locals }) => {
  const headers = { 'cache-control': 'no-store' };
  try {
    locals.database.check();
  } catch (error) {
    if (!isFailing) {
      isFailing = true;
      report({ message: "The health check failed: the database can't be read", error });
    }
    return new Response('failing', { status: 503, headers });
  }
  if (isFailing) {
    isFailing = false;
    logLine('[tiny] The health check passes again');
  }
  return new Response('ok', { headers });
};
