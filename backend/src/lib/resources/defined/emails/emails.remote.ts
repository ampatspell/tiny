import { error } from '@sveltejs/kit';
import { query } from '$app/server';
import * as v from 'valibot';
import { assertRole, emails, renderEmail } from '#lib/server/index.js';
import { ErrorCode } from '#lib/errors.js';
import type { EmailDefinition } from '#lib/emails.js';

// `Tiny.Emails` is typed by each email's own props: here any email, rendered with its own sample
const all = emails as Record<string, EmailDefinition>;

/** An email rendered with its sample props, by its name. */
const renderSample = async (id: string) => {
  const definition = all[id];
  if (!definition) {
    error(404, 'Not found', { code: ErrorCode.notFound });
  }
  const rendered = await renderEmail(definition.component, definition.sample);
  return { id, ...rendered };
};

/** One of the app's emails, rendered with its sample props: its name as `id`, its subject, HTML and plain text. */
export type EmailSample = Awaited<ReturnType<typeof renderSample>>;

/** The app's emails, for the emails resource's list: each by its name, with its subject from its sample. */
export const getEmailList = query(async () => {
  await assertRole('admin');
  return await Promise.all(
    Object.keys(all).map(async (id) => {
      const { subject } = await renderSample(id);
      return { id, subject };
    }),
  );
});

/** One of the app's emails by its name, rendered with its sample props, for the emails resource's screen. */
export const getEmail = query(v.string(), async (id) => {
  await assertRole('admin');
  return await renderSample(id);
});
