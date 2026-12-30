import { error } from '@sveltejs/kit';
import { command, query } from '$app/server';
import * as v from 'valibot';
import { assertNewId, assertRole, EmailTakenError, getUsers, getVerifiedToken } from '#lib/server/index.js';
import { roles } from '#lib/auth/roles.js';
import { ErrorCode } from '#lib/errors.js';
import { EmailSchema, IdSchema, PasswordSchema } from '#lib/utils/schema.js';

const RoleSchema = v.pipe(v.string(), v.picklist(roles));

/** One of the app's users, for the users resource's list and its screen. */
export type User = {
  /** The user's id. */
  id: string;
  /** The email they sign in with. */
  email: string;
  /** Their full name; `null` if they have none. */
  fullName: string | null;
  /** Their role: a default one, or one of the app's. */
  role: Tiny.Role;
};

const toUser = ({ id, email, fullName, role }: User): User => {
  return { id, email, fullName, role };
};

/** The app's users, for the users resource's list. */
export const getUserList = query(async () => {
  await assertRole('admin');
  const users = await getUsers().listUsers();
  return users.map(toUser);
});

/** One of the app's users by its id, for the users resource's screen. */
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

/** Adds a user, and refreshes the list. Rejects with a 409 if the email is already used. */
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
 * everywhere, but for whoever changes their own, here. Rejects with a 409 if the email is already used.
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

/** Deletes a user by its id, and refreshes the list. */
export const deleteUser = command(v.object({ id: v.string() }), async ({ id }) => {
  await assertRole('admin');
  await getUsers().deleteUser(id);
  void getUserList().refresh();
});
