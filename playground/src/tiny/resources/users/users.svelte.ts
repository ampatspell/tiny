import { ResourceEditor } from '@ampatspell/tiny/resources/editor.svelte';
import { ResourceList } from '@ampatspell/tiny/resources/list.svelte';
import type { ResourceDefaults, ResourceEditorData } from '@ampatspell/tiny/resources/define';
import { optionalPassword, requiredEmail, requiredPassword } from '@ampatspell/tiny/fields/models/validator.svelte';
import { ErrorCode, isErrorCode } from '@ampatspell/tiny/errors';
import Page from './page.svelte';
import { useEvent } from '@ampatspell/tiny/events/events.svelte';
import { createUser, deleteUser, getUserList, saveUser, type User } from './users.remote';
import { sentenceCase } from '@ampatspell/tiny/utils/string';
import { roles } from '@ampatspell/tiny/auth/roles';

/** The role dropdown's items: the app's roles. */
const roleItems = roles.map((value) => {
  return { value, label: sentenceCase(value) };
});

const transform = (data: ResourceEditorData<User>) => {
  return {
    ...data,
    // The field edits a string: blank is none
    fullName: data.fullName ?? '',
    // Never loaded: a new user's password, or a new one for a user
    password: '',
  };
};

type UserValues = ReturnType<typeof transform>;

/** The users in the sidebar, each by its email and role, and a new one's data. */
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

export class UserEdit extends ResourceEditor<User, UserValues> {
  protected readonly transform = transform;
  readonly component = Page;
  readonly title = $derived(this.data.email);

  readonly fields = this.define(({ string, dropdown }) => {
    const email = string('email', {
      autofocus: this.isNew,
      autocomplete: 'off',
      validator: requiredEmail,
    });

    const fullName = string('fullName');

    const password = string('password', {
      label: this.isNew ? 'Password' : 'New password',
      description: this.isNew ? undefined : 'Leave blank to keep the current one',
      type: 'password',
      autocomplete: 'new-password',
      validator: this.isNew ? requiredPassword : optionalPassword,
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

  /** Calls `run`, showing that the email is already used beside its field. */
  private readonly withEmailTaken = <T>(run: () => Promise<T>) => {
    return this.withErrors({
      run,
      onError: (error) => {
        if (isErrorCode(error, ErrorCode.emailTaken)) {
          return { field: 'email' };
        }
      },
    });
  };

  protected readonly create = async () => {
    const { email, fullName, password, role } = this.fields.serialized.all;
    return await this.withEmailTaken(() => createUser({ email, fullName, password, role }));
  };

  protected readonly save = async (id: string) => {
    const dirty = this.fields.serialized.dirty;
    if (dirty) {
      const { email, fullName, password, role } = dirty;
      // A cleared password keeps the current one
      await this.withEmailTaken(() => saveUser({ id, email, fullName, password: password || undefined, role }));
      // Never loaded, so the saved data doesn't reset it
      this.fields.record.password.rollback();
    }
  };

  protected readonly destroy = async (id: string) => {
    await deleteUser({ id });
  };
}
