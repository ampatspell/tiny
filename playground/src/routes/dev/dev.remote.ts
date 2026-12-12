import { dev } from '$app/env';
import { query } from '$app/server';
import { error } from '@sveltejs/kit';
import { emails, renderEmail } from '@ampatspell/tiny/server';

/** The welcome email, rendered with sample props: for trying emails out in dev only. */
export const getWelcomeEmail = query(async () => {
  if (!dev) {
    error(404, 'Not found');
  }
  return renderEmail(emails.welcome!, { name: 'Zeeba', url: 'http://localhost:5173/_admin' });
});
