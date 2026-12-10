import { error } from '@sveltejs/kit';
import { command, query } from '$app/server';
import * as v from 'valibot';
import { assertRole, EmailTakenError, getUsers } from '@tiny/backend/server';
import { roles } from '@tiny/backend/auth/roles';
import { ErrorCode } from '@tiny/backend/errors';

type Role = Tiny.Role;

/** A role: any string from the client (a dropdown field's value), checked to be one of the app's. */
const RoleSchema = v.pipe(v.string(), v.picklist(roles));

/** A user in the sidebar's list. */
export type UserSummary = {
  id: string;
  email: string;
  role: Role;
};

/** All users, for the sidebar. Admins only, as all of these. */
export const getUserList = query(async (): Promise<UserSummary[]> => {
  await assertRole('admin');
  const users = await getUsers().listUsers();
  return users.map(({ id, email, role }) => {
    return { id, email, role };
  });
});

/** A user, as their editor edits them. */
export type User = {
  id: string;
  email: string;
  role: Role;
};

/** A user by its id, for its editor. */
export const getUser = query(v.string(), async (id): Promise<User> => {
  await assertRole('admin');
  const user = await getUsers().getUser(id);
  if (!user) {
    error(404, 'Not found', { code: ErrorCode.notFound });
  }
  return { id: user.id, email: user.email, role: user.role };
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

/** Adds a user, refreshes the list, and returns its id. */
export const createUser = command(
  v.object({
    email: v.pipe(v.string(), v.trim(), v.nonEmpty()),
    password: v.pipe(v.string(), v.nonEmpty()),
    role: RoleSchema,
  }),
  async (values): Promise<string> => {
    await assertRole('admin');
    const user = await withEmailTaken(() => getUsers().addUser(values));
    await getUserList().refresh();
    return user.id;
  },
);

/** Changes a user's email or password, and refreshes it and the list. */
export const saveUser = command(
  v.object({
    id: v.string(),
    email: v.optional(v.string()),
    password: v.optional(v.string()),
    role: v.optional(RoleSchema),
  }),
  async ({ id, ...changes }) => {
    await assertRole('admin');
    await withEmailTaken(() => getUsers().updateUser(id, changes));
    await Promise.all([getUser(id).refresh(), getUserList().refresh()]);
  },
);

/** Deletes a user, and refreshes the list. */
export const deleteUser = command(v.object({ id: v.string() }), async ({ id }) => {
  await assertRole('admin');
  await getUsers().deleteUser(id);
  await getUserList().refresh();
});
