import { log, outro, select, text } from '@clack/prompts';
import { createUsers, defaultRoles, type UsersService } from '@ampatspell/tiny-server';
import { passwordLength } from '@ampatspell/tiny-server/password-length';
import { randomBytes } from 'node:crypto';
import type { ViteDevServer } from 'vite';
import { openAppDatabase, withApp } from '../app.js';
import type { Args } from '../args.js';
import { orExit } from '../prompts.js';
import { run } from '../utils.js';

/** A new user's role, unless given another: what the admin, and most of what's behind a role, is for. */
const NEW_ROLE = 'admin';

/** What the sign-in form takes as an email. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Why `email` can't be one, or `undefined` if it can. */
const validateEmail = (email = '') => {
  return EMAIL.test(email) ? undefined : `"${email}" isn't an email`;
};

/** Why `password` can't be a new one, or `undefined` if it can: as the sign-up form, it takes no space at either end. */
const validatePassword = (password: string) => {
  const { min, max } = passwordLength;
  if (password.length < min || password.length > max || password !== password.trim()) {
    return `A password is ${min} to ${max} characters, with no space at either end`;
  }
};

/** The app's roles, the default ones included: from its `src/tiny/roles.ts`. */
const appRoles = async (vite: ViteDevServer) => {
  const { roles } = (await vite.ssrLoadModule('virtual:tiny/roles')) as { roles?: readonly string[] };
  return roles ?? defaultRoles;
};

/** The email and role given, or asked for if there's a terminal to ask in. */
const resolveUser = async ({ positionals: [given], role }: Args, roles: readonly string[]) => {
  if (given !== undefined) {
    return { email: given, role };
  }
  if (!process.stdin.isTTY) {
    throw new Error('An email is required: tiny user <email>');
  }
  const email = orExit(await text({ message: 'Email', placeholder: 'admin@example.com', validate: validateEmail }));
  if (role !== undefined) {
    return { email, role };
  }
  const options = roles.map((value) => ({ value, label: value }));
  return { email, role: orExit(await select({ message: 'Role', options, initialValue: NEW_ROLE })) };
};

/** Changes the user `id`'s role and password to those given; says which. */
const changeUser = async (users: UsersService, id: string, role: string | undefined, password: string | undefined) => {
  const user = await users.updateUser(id, { role, password });
  if (!user) {
    throw new Error('The user was deleted meanwhile');
  }
  const changes = [role !== undefined && `role: ${role}`, password !== undefined && 'a new password'].filter(Boolean);
  return `Changed ${user.email}, ${changes.join(', ')}`;
};

/** Adds a user with `email`, its password made up and logged if it isn't given; says what their role is. */
const addUser = async (users: UsersService, email: string, role: string, password: string | undefined) => {
  if (role !== NEW_ROLE && (await users.listUsers()).length === 0) {
    throw new Error(`The app's first user is always an admin: add one first, tiny user <email>, then the ${role}`);
  }
  const secret = password ?? randomBytes(12).toString('base64url');
  const user = await users.addUser({ email, role, password: secret });
  if (password === undefined) {
    log.step(`Password: ${secret}`);
  }
  return `Added ${user.email}, role: ${user.role}`;
};

/**
 * Adds a user with a role, admin unless given another, or changes the role or password of the one with that email:
 * straight into the app's database, so nobody is sent an email. For development.
 */
export const user = async (args: Args) => {
  const { password } = args;
  const message = await withApp(async (vite) => {
    const roles = await appRoles(vite);
    const { email, role } = await resolveUser(args, roles);
    const invalid = run(() => {
      const invalidEmail = validateEmail(email);
      if (invalidEmail !== undefined) {
        return invalidEmail;
      }
      if (role !== undefined && !roles.includes(role)) {
        return `The app has no role "${role}", only ${roles.join(', ')}: src/tiny/roles.ts defines them`;
      }
      if (password !== undefined) {
        return validatePassword(password);
      }
    });
    if (invalid !== undefined) {
      throw new Error(invalid);
    }
    const database = await openAppDatabase(vite);
    try {
      const users = createUsers(database, { roles });
      const existing = await users.getUserByEmail(email);
      if (!existing) {
        return await addUser(users, email, role ?? NEW_ROLE, password);
      }
      if (role === undefined && password === undefined) {
        throw new Error(
          `${existing.email} is there already, role: ${existing.role}. Change it with --role or --password`,
        );
      }
      return await changeUser(users, existing.id, role, password);
    } finally {
      await database.close();
    }
  });
  outro(message);
};
