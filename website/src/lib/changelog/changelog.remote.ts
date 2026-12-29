import { prerender } from '$app/server';
import { loadChangelog } from '#lib/server/changelog.js';

/** What changed in each version, in all the packages. Public. Read from their changelogs as the site is built. */
export const getChangelog = prerender(loadChangelog);
