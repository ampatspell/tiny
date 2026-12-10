import { error } from '@sveltejs/kit';
import { command, query } from '$app/server';
import * as v from 'valibot';
import { EmailTakenError, getUsers } from '@tiny/backend/server';

/** A user in the sidebar's list. */
export type UserSummary = {
  id: string;
  email: string;
};

/** All users, for the sidebar. */
export const getUserList = query(async (): Promise<UserSummary[]> => {
  const users = await getUsers().listUsers();
  return users.map(({ id, email }) => {
    return { id, email };
  });
});

/** A user, as their editor edits them. */
export type User = {
  id: string;
  email: string;
};

/** A user by its id, for its editor. */
export const getUser = query(v.string(), async (id): Promise<User> => {
  const user = await getUsers().getUser(id);
  if (!user) {
    error(404, 'Not found');
  }
  return { id: user.id, email: user.email };
});

/** Runs `cb`, turning an email that is already used into a 409. */
const withEmailTaken = async <T>(cb: () => Promise<T>) => {
  try {
    return await cb();
  } catch (err) {
    if (err instanceof EmailTakenError) {
      error(409, 'Email is already used');
    }
    throw err;
  }
};

/** Adds a user, refreshes the list, and returns its id. */
export const createUser = command(
  v.object({
    email: v.string(),
    password: v.string(),
  }),
  async (values): Promise<string> => {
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
  }),
  async ({ id, ...changes }) => {
    await withEmailTaken(() => getUsers().updateUser(id, changes));
    await Promise.all([getUser(id).refresh(), getUserList().refresh()]);
  },
);

/** Deletes a user, and refreshes the list. */
export const deleteUser = command(v.object({ id: v.string() }), async ({ id }) => {
  await getUsers().deleteUser(id);
  await getUserList().refresh();
});
