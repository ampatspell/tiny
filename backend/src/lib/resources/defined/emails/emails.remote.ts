import { error } from '@sveltejs/kit';
import { command, query } from '$app/server';
import * as v from 'valibot';
import { assertRole, emails, renderEmail, sendEmail } from '#lib/server/index.js';
import { report } from '#lib/server/_server.js';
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

/** One of the app's emails in the emails resource's list: its name as `id`, and its subject. */
export type EmailSummary = Awaited<ReturnType<typeof getEmailList>>[number];

/** One of the app's emails by its name, rendered with its sample props, for the emails resource's screen. */
export const getEmail = query(v.string(), async (id) => {
  await assertRole('admin');
  return await renderSample(id);
});

/**
 * Sends one of the app's emails by its name, with its sample props, to the signed-in admin, with the app's
 * `deliverEmail`: resolves to the address it went to. Rejects with a 502 and why, if it couldn't be delivered.
 */
export const sendTestEmail = command(v.string(), async (id) => {
  const user = await assertRole('admin');
  const definition = all[id];
  if (!definition) {
    error(404, 'Not found', { code: ErrorCode.notFound });
  }
  try {
    await sendEmail({ name: id, props: definition.sample, to: user.email });
  } catch (err) {
    report({ message: `${id} to ${user.email} failed`, error: err, context: { email: id, userId: user.id } });
    // An admin's: they see why, as the app's own errors only reach the client as "Internal Error"
    const message = err instanceof Error ? err.message : String(err);
    error(502, message, { code: ErrorCode.emailNotSent });
  }
  return user.email;
});
