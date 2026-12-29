import { command, getRequestEvent, query } from '$app/server';
import { COLOR_SCHEME_COOKIE as COOKIE, parseColorScheme, PickedColorSchemeSchema } from './_color-scheme';

/** Where the cookie is sent: everywhere on the site. */
const PATH = '/';

/** How long the cookie is kept, in seconds: 400 days, the longest that browsers do. */
const MAX_AGE = 400 * 24 * 60 * 60;

/** Which color scheme is picked, from its cookie: for rendering on the server, as the browser reads the cookie itself. */
export const getPickedColorScheme = query(() => {
  return parseColorScheme(getRequestEvent().cookies.get(COOKIE));
});

/**
 * Keeps the color scheme that's picked in its cookie, or deletes that for the system's. Set here, not in the browser, as
 * Safari keeps those a page sets for only 7 days.
 */
export const pickColorScheme = command(PickedColorSchemeSchema, (picked) => {
  const { cookies } = getRequestEvent();
  if (picked === 'system') {
    cookies.delete(COOKIE, { path: PATH });
  } else {
    cookies.set(COOKIE, picked, { path: PATH, sameSite: 'lax', maxAge: MAX_AGE, httpOnly: false });
  }
});
