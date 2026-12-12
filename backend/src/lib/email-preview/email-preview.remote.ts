import { error } from '@sveltejs/kit';
import { query } from '$app/server';
import * as v from 'valibot';
import { assertRole } from '../server';
import { emails, listEmails, renderEmail } from '../server/emails';
import { ErrorCode } from '#lib/errors.js';

/** Every email, as `listEmails` gives them: the app's, and those tiny's features send. For admins. */
export const getEmails = query(async () => {
  await assertRole('admin');
  return listEmails();
});

/**
 * An email rendered with the sample props its body exports as `preview`; `undefined` for one of tiny's the app doesn't
 * have; else a 404. For admins.
 */
export const getEmailPreview = query(v.string(), async (name) => {
  await assertRole('admin');
  const email = emails[name];
  if (email) {
    return renderEmail(email, email.preview ?? {});
  }
  if (!listEmails().some((listed) => listed.name === name)) {
    error(404, 'Not found', { code: ErrorCode.notFound });
  }
  return undefined;
});
