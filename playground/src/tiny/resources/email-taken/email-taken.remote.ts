import { error } from '@sveltejs/kit';
import { command, query } from '$app/server';
import * as v from 'valibot';
import { assertRole } from '@ampatspell/tiny/server';
import { ErrorCode } from '@ampatspell/tiny/errors';
import { EmailSchema } from '@ampatspell/tiny/utils/schema';

/** An email to edit, no user's. */
export const getEmailTaken = query(async () => {
  await assertRole('admin');
  return { id: 'email-taken', email: 'someone@example.com' };
});

/** Rejects any email as `saveUser` does one that is already used, without saving anything. */
export const saveEmailTaken = command(v.object({ email: EmailSchema }), async () => {
  await assertRole('admin');
  error(409, 'Email is already used', { code: ErrorCode.emailTaken });
});
