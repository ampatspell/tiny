import { query } from '$app/server';
import { error } from '@sveltejs/kit';
import * as v from 'valibot';
import { emails, renderEmail } from '#lib/server/emails.js';

/** The names of the app's emails, for the preview's navigation. Only in development. */
export const getEmailNames = query(async () => {
  if (!import.meta.env.DEV) {
    error(404);
  }
  return Object.keys(emails).sort();
});

/** An email rendered with the sample props its body exports as `preview`. Only in development. */
export const getEmailPreview = query(v.string(), async (name) => {
  const email = emails[name];
  if (!import.meta.env.DEV || !email?.subject || !email.body) {
    error(404);
  }
  return renderEmail({ subject: email.subject, body: email.body }, email.preview ?? {});
});
