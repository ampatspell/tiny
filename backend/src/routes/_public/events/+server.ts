import type { RequestHandler } from './$types';
import { getVerifiedToken } from '#lib/server/auth.js';
import { isAnonymousAllowed } from '#lib/events/_options.js';

/**
 * The events the server pushes to this browser, as Server-Sent Events: those for the signed-in user, as they are when
 * it connects, for their role, and for everyone. No one signed in gets those for everyone only if the app's
 * `src/tiny/events.ts` allows it (`anonymous`); else a 204, which tells the browser not to connect again.
 */
export const GET: RequestHandler = async ({ request, locals }) => {
  const verified = await getVerifiedToken();
  const user = verified?.user;
  if (!user && !isAnonymousAllowed) {
    return new Response(null, { status: 204 });
  }
  const stream = locals.events.connect({
    userId: user?.id,
    role: user?.role,
    sessionId: verified?.sessionId,
    signal: request.signal,
  });
  return new Response(stream, {
    headers: {
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache',
      // So nginx sends each event as it comes, instead of buffering them
      'x-accel-buffering': 'no',
    },
  });
};
