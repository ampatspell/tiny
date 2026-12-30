import { roles } from '#lib/auth/roles.js';
import { ErrorCode, isErrorCode } from '#lib/errors.js';
import { useEvent } from '#lib/events/events.svelte.js';
import type { KnownErrors } from '#lib/fields/models/errors.js';
import { optionalPassword, requiredEmail, requiredPassword } from '#lib/fields/models/validator.svelte.js';
import { sentenceCase } from '#lib/utils/string.js';
import { run } from '#lib/utils/utils.js';
import type { ResourceDefaults } from '../../define';
import { ResourceEditor } from '../../editor.svelte';
import { ResourceList } from '../../list.svelte';
import Page from './page.svelte';
import { createUser, deleteUser, getUserList, saveUser, type User } from './users.remote';

/** The role dropdown's items: the app's roles. */
const roleItems = roles.map((value) => {
  return { value, label: sentenceCase(value) };
});

const transform = (data: User) => {
  return {
    ...data,
    // The field edits a string: blank is none
    fullName: data.fullName ?? '',
    // Never loaded: a new user's password, or a new one for a user
    password: '',
  };
};

/** The app's users in the sidebar: each by its email and role, and a new one's data. */
export class UsersList extends ResourceList<User, User> {
  readonly defaults: ResourceDefaults<User> = {
    email: '',
    fullName: null,
    role: 'visitor',
  };

  readonly label = (item: User) => {
    return { label: item.email, description: item.role };
  };

  // Someone signed up themselves: the list shows them (only admins are sent it)
  protected readonly effect = () => {
    useEvent('user-did-sign-up', () => {
      void getUserList().refresh();
    });
  };
}

/** Edits one of the app's users, or a new one: its email, full name, password and role. */
export class UserEditor extends ResourceEditor<User, ReturnType<typeof transform>> {
  protected readonly transform = transform;
  readonly page = Page;
  readonly title = $derived(this.data.email);

  readonly fields = this.define(({ string, dropdown }) => {
    const email = string('email', {
      autofocus: this.isNew,
      autocomplete: 'off',
      validator: requiredEmail,
    });

    const fullName = string('fullName');

    const passwordOptions = run(() => {
      if (this.isNew) {
        return { label: 'Password', validator: requiredPassword };
      }
      return {
        label: 'New password',
        description: 'Leave blank to keep the current one',
        validator: optionalPassword,
      };
    });

    const password = string('password', {
      ...passwordOptions,
      type: 'password',
      autocomplete: 'new-password',
    });

    const role = dropdown('role', {
      items: roleItems,
      identifier: 'value',
    });

    return {
      email,
      fullName,
      password,
      role,
    };
  });

  protected readonly knownErrors: KnownErrors<UserEditor> = (error) => {
    if (isErrorCode(error, ErrorCode.emailTaken)) {
      return { field: 'email' };
    }
  };

  protected readonly create = async (id: string) => {
    const { email, fullName, password, role } = this.fields.serialized.all;
    await this.withKnownErrors(() => createUser({ id, email, fullName, password, role }));
  };

  protected readonly save = async (id: string) => {
    const dirty = this.fields.serialized.dirty;
    if (dirty) {
      const { email, fullName, password, role } = dirty;
      // A cleared password keeps the current one
      await this.withKnownErrors(() => saveUser({ id, email, fullName, password: password || undefined, role }));
      // Never loaded, so the saved data doesn't reset it
      this.fields.record.password.rollback();
    }
  };

  protected readonly destroy = async (id: string) => {
    await deleteUser({ id });
  };
}
