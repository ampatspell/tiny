import { sql, type Selectable, type Updateable } from 'kysely';
import { currentTimestamp, isUniqueViolation, secret, type DatabaseService } from '../database/index.js';
import type { DB } from '../database/schema.js';
import { serverTablesOf } from '../database/sql.js';
import { createReport, type OnError } from '../errors.js';
import { createId } from '../id.js';
import { maxEmailLength, passwordLength, validateEmail, validatePassword } from './validation.js';
import { hashPassword, verifyPassword } from './password.js';

export { hashPassword, maxEmailLength, passwordLength, validateEmail, validatePassword, verifyPassword };

/** A new user's role, unless given another: also the column's default. */
export const DEFAULT_ROLE = 'visitor';

/** The roles every app has; an app can add more (`UsersOptions.roles`). */
export const defaultRoles = [DEFAULT_ROLE, 'admin'] as const;

/** One of the roles every app has. */
export type DefaultRole = (typeof defaultRoles)[number];

/** A user, without the password hash. `R`: their role, one of the app's. */
export type User<R extends string = string> = {
  id: string;
  email: string;
  /** `null` if they have none. */
  fullName: string | null;
  role: R;
  createdAt: string;
  updatedAt: string;
};

export type AddUserOptions<R extends string = string> = {
  /** As `createId()` makes them. @default a new one */
  id?: string;
  email: string;
  password: string;
  /** The whitespace around it is trimmed; blank is none. @default none */
  fullName?: string | null;
  /** @default 'visitor' */
  role?: R;
};

export type UpdateUserOptions<R extends string = string> = {
  email?: string;
  password?: string;
  /** The whitespace around it is trimmed; blank or `null` removes it. */
  fullName?: string | null;
  role?: R;
};

/** How `updateUser` changes a user. */
export type UpdateUserSettings = {
  /**
   * The id of a session that stays signed in when the password is changed, such as that of the user changing their own.
   * @default none
   */
  keepSession?: string;
};

export type UsersOptions<R extends string = string> = {
  /** All roles a user can have: `defaultRoles` and the app's own. @default defaultRoles */
  roles?: readonly R[];
  /** Called with each error the users service catches and carries on from, such as a change listener's. */
  onError?: OnError;
};

/** Thrown when an email is already used by another user (regardless of case). */
export class EmailTakenError extends Error {
  constructor(readonly email: string) {
    super(`[tiny] Email "${email}" is already used`);
    this.name = 'EmailTakenError';
  }
}

const columns = ['id', 'email', 'fullName', 'role', 'createdAt', 'updatedAt'] as const;

type UserRow = Pick<Selectable<DB['users']>, (typeof columns)[number]>;

const normalizeEmail = (email: string) => {
  const normalized = email.trim();
  const invalid = validateEmail(normalized);
  if (invalid !== undefined) {
    throw new Error(`[tiny] Invalid email: ${invalid}`);
  }
  return normalized;
};

const normalizeFullName = (fullName: string | null | undefined) => {
  return fullName?.trim() || null;
};

const checkPassword = (password: string) => {
  const invalid = validatePassword(password);
  if (invalid !== undefined) {
    throw new Error(`[tiny] Invalid password: ${invalid}`);
  }
  return password;
};

/** The users service. `R`: the app's roles. */
export type UsersService<R extends string = string> = {
  /** All roles a user can have. */
  roles: readonly R[];
  /** Whether `value` is one of `roles`. */
  isRole: (value: unknown) => value is R;
  /**
   * Adds a user: the first one an `admin`, whatever their `role`. Rejects with `EmailTakenError` if the email is
   * used, and if `validateEmail` doesn't take the email, `validatePassword` the password, or the role isn't one of
   * `roles`.
   */
  addUser: (options: AddUserOptions<R>) => Promise<User<R>>;
  /** The user with `id`, if any. */
  getUser: (id: string) => Promise<User<R> | undefined>;
  /** The user with `email` (regardless of case), if any. */
  getUserByEmail: (email: string) => Promise<User<R> | undefined>;
  /** Whether there are any users: the first one added is an admin. */
  hasUsers: () => Promise<boolean>;
  /** All users, oldest first. */
  listUsers: () => Promise<User<R>[]>;
  /**
   * Changes a user's email, full name, password or role. Resolves to the user, or `undefined` if there is none.
   * Rejects as `addUser`. A new password signs them out everywhere, but for the session `keepSession`, if given.
   */
  updateUser: (
    id: string,
    options: UpdateUserOptions<R>,
    settings?: UpdateUserSettings,
  ) => Promise<User<R> | undefined>;
  /** Deletes a user, and signs them out everywhere. Resolves to whether there was one. */
  deleteUser: (id: string) => Promise<boolean>;
  /** The user with `email` if `password` is theirs, else `undefined`. */
  authenticate: (email: string, password: string) => Promise<User<R> | undefined>;
  /**
   * Calls `listener` with a user's id after they are changed (`updateUser`) or deleted (`deleteUser`), in this
   * process. Returns a function that stops calling it.
   */
  onDidChange: (listener: (id: string) => void) => () => void;
};

/** The users service, over the database service (migrated: the server's `users` table). */
export const createUsers = <T extends DB, R extends string = string>(
  database: DatabaseService<T>,
  options: UsersOptions<R> = {},
): UsersService<R> => {
  // Without the app's roles, `R` is its default: any string
  const roles = options.roles ?? (defaultRoles as readonly string[] as readonly R[]);
  for (const role of defaultRoles) {
    if (!(roles as readonly string[]).includes(role)) {
      throw new Error(`[tiny] Roles should include "${role}"`);
    }
  }

  const isRole = (value: unknown): value is R => {
    return roles.includes(value as R);
  };

  const checkRole = (role: R) => {
    if (!isRole(role)) {
      throw new Error(`[tiny] Role "${String(role)}" is not one of ${roles.join(', ')}`);
    }
    return role;
  };

  const toUser = (row: UserRow): User<R> => {
    // Only `addUser` and `updateUser` write it, which check it; a role the app no longer has is still read as is
    const role = row.role as R;
    const { id, email, fullName, createdAt, updatedAt } = row;
    return { id, email, fullName, role, createdAt, updatedAt };
  };

  const db = serverTablesOf(database);
  const dummyHash = hashPassword(createId());

  const report = createReport(options.onError);
  const listeners = new Set<(id: string) => void>();

  const didChange = (id: string) => {
    for (const listener of listeners) {
      try {
        listener(id);
      } catch (error) {
        report({ message: 'A user change listener failed', error, context: { userId: id } });
      }
    }
  };

  const getUser = async (id: string) => {
    const row = await db.selectFrom('users').select(columns).where('id', '=', id).executeTakeFirst();
    return row && toUser(row);
  };

  const withEmailTaken = async <T>(email: string, run: () => Promise<T>) => {
    try {
      return await run();
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new EmailTakenError(email);
      }
      throw error;
    }
  };

  const addUser = async (options: AddUserOptions<R>) => {
    const email = normalizeEmail(options.email);
    const fullName = normalizeFullName(options.fullName);
    const passwordHash = await hashPassword(checkPassword(options.password));
    const role = options.role === undefined ? DEFAULT_ROLE : checkRole(options.role);
    // The first user is an admin. One statement, so another user can't be added between checking for users and
    // adding this one
    const value = sql<string>`(case when exists (select 1 from users) then ${role} else 'admin' end)`;
    const row = await withEmailTaken(email, () =>
      db
        .insertInto('users')
        .values({
          id: options.id ?? createId(),
          email,
          fullName,
          passwordHash: secret(passwordHash, 'password'),
          role: value,
        })
        .returning(columns)
        .executeTakeFirstOrThrow(),
    );
    return toUser(row);
  };

  const hasUsers = async () => {
    const row = await db.selectFrom('users').select('id').limit(1).executeTakeFirst();
    return row !== undefined;
  };

  const getUserByEmail = async (email: string) => {
    // `email` is `collate nocase`, so this matches regardless of case
    const row = await db.selectFrom('users').select(columns).where('email', '=', email.trim()).executeTakeFirst();
    return row && toUser(row);
  };

  const listUsers = async () => {
    const rows = await db.selectFrom('users').select(columns).orderBy('createdAt').orderBy('id').execute();
    return rows.map(toUser);
  };

  const updateUser = async (id: string, options: UpdateUserOptions<R>, { keepSession }: UpdateUserSettings = {}) => {
    const values: Pick<Updateable<DB['users']>, 'email' | 'fullName' | 'role'> & {
      passwordHash?: ReturnType<typeof secret<string>>;
    } = {};
    if (options.email !== undefined) {
      values.email = normalizeEmail(options.email);
    }
    if (options.fullName !== undefined) {
      values.fullName = normalizeFullName(options.fullName);
    }
    if (options.password !== undefined) {
      values.passwordHash = secret(await hashPassword(checkPassword(options.password)), 'password');
    }
    if (options.role !== undefined) {
      values.role = checkRole(options.role);
    }
    if (Object.keys(values).length === 0) {
      return getUser(id);
    }

    const row = await withEmailTaken(values.email ?? '', () =>
      db.transaction().execute(async (transaction) => {
        if (values.passwordHash) {
          // Whoever has signed in with the old one signs in again
          await transaction
            .deleteFrom('userSessions')
            .where('userId', '=', id)
            .$if(keepSession !== undefined, (query) => query.where('id', '!=', keepSession!))
            .execute();
        }
        return await transaction
          .updateTable('users')
          .set({ ...values, updatedAt: currentTimestamp() })
          .where('id', '=', id)
          .returning(columns)
          .executeTakeFirst();
      }),
    );
    if (!row) {
      return undefined;
    }
    didChange(id);
    return toUser(row);
  };

  const deleteUser = async (id: string) => {
    const result = await db.deleteFrom('users').where('id', '=', id).executeTakeFirst();
    const deleted = result.numDeletedRows > 0n;
    if (deleted) {
      didChange(id);
    }
    return deleted;
  };

  const authenticate = async (email: string, password: string) => {
    const row = await db
      .selectFrom('users')
      .select([...columns, 'passwordHash'])
      .where('email', '=', email.trim())
      .executeTakeFirst();
    // Hashes even without a user, so the time taken doesn't tell whether the email is used
    const valid = await verifyPassword(password, row?.passwordHash ?? (await dummyHash));
    if (!row || !valid) {
      return undefined;
    }
    return toUser(row);
  };

  const onDidChange = (listener: (id: string) => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  return {
    roles,
    isRole,
    addUser,
    getUser,
    getUserByEmail,
    hasUsers,
    listUsers,
    updateUser,
    deleteUser,
    authenticate,
    onDidChange,
  };
};
