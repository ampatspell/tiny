import { error } from '@sveltejs/kit';
import { command, getRequestEvent, query } from '$app/server';
import * as v from 'valibot';
import {
  assertNewId,
  assertRole,
  EmailTakenError,
  getUsers,
  getVerifiedToken,
  sendEmail,
} from '@ampatspell/tiny/server';
import { roles } from '@ampatspell/tiny/auth/roles';
import { ErrorCode } from '@ampatspell/tiny/errors';
import { EmailSchema, IdSchema, PasswordSchema } from '@ampatspell/tiny/utils/schema';

type Role = Tiny.Role;

const RoleSchema = v.pipe(v.string(), v.picklist(roles));

export type User = {
  id: string;
  email: string;
  fullName: string | null;
  role: Role;
};

const toUser = ({ id, email, fullName, role }: User) => {
  return { id, email, fullName, role };
};

export const getUserList = query(async () => {
  await assertRole('admin');
  const users = await getUsers().listUsers();
  return users.map(toUser);
});

/** A user by its id, for its editor. */
export const getUser = query(v.string(), async (id) => {
  await assertRole('admin');
  const user = await getUsers().getUser(id);
  if (!user) {
    error(404, 'Not found', { code: ErrorCode.notFound });
  }
  return toUser(user);
});

/** Runs `cb`, turning an email that is already used into a 409. */
const withEmailTaken = async <T>(cb: () => Promise<T>) => {
  try {
    return await cb();
  } catch (err) {
    if (err instanceof EmailTakenError) {
      error(409, 'Email is already used', { code: ErrorCode.emailTaken });
    }
    throw err;
  }
};

/** Adds a user, and refreshes the list. */
export const createUser = command(
  v.object({
    id: IdSchema,
    email: EmailSchema,
    fullName: v.string(),
    password: PasswordSchema,
    role: RoleSchema,
  }),
  async (values) => {
    await assertRole('admin');
    await assertNewId('users', values.id);
    await withEmailTaken(() => getUsers().addUser(values));
    void getUserList().refresh();
  },
);

/**
 * Changes a user's email, full name, password or role, and refreshes it and the list. A new password signs them out
 * everywhere, but for whoever changes their own, here.
 */
export const saveUser = command(
  v.object({
    id: v.string(),
    email: v.optional(EmailSchema),
    fullName: v.optional(v.string()),
    password: v.optional(PasswordSchema),
    role: v.optional(RoleSchema),
  }),
  async ({ id, ...changes }) => {
    await assertRole('admin');
    const verified = await getVerifiedToken();
    await withEmailTaken(() => getUsers().updateUser(id, changes, { keepSession: verified?.sessionId }));
    void getUser(id).refresh();
    void getUserList().refresh();
  },
);

/** Sends a user the welcome email, as signing up does. Returns the address it went to. */
export const sendWelcome = command(v.object({ id: v.string() }), async ({ id }) => {
  await assertRole('admin');
  const user = await getUsers().getUser(id);
  if (!user) {
    error(404, 'Not found', { code: ErrorCode.notFound });
  }
  const url = new URL('/_admin', getRequestEvent().url).href;
  await sendEmail({ name: 'welcome', props: { name: user.email, url }, to: user.email });
  return user.email;
});

/** Deletes a user, and refreshes the list. */
export const deleteUser = command(v.object({ id: v.string() }), async ({ id }) => {
  await assertRole('admin');
  await getUsers().deleteUser(id);
  void getUserList().refresh();
});
