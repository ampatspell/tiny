import { ResourceEditor } from '@ampatspell/tiny/resources/editor.svelte';
import type { ResourceEditorData } from '@ampatspell/tiny/resources/define';
import { optionalPassword, requiredEmail, requiredPassword } from '@ampatspell/tiny/fields/models/validator.svelte';
import Page from './page.svelte';
import { useEvents } from '@ampatspell/tiny/events/events.svelte';
import { createUser, deleteUser, getUserList, saveUser, type User } from './users.remote';
import { sentenceCase } from '@ampatspell/tiny/utils/string';
import { roles } from '@ampatspell/tiny/auth/roles';

// Someone signed up themselves: the admins' list of users shows them (only admins are sent it)
useEvents().on('user-did-sign-up', () => {
  void getUserList().refresh();
});

/** The role dropdown's items: the app's roles. */
const roleItems = roles.map((value) => {
  return { value, label: sentenceCase(value) };
});

const transform = (data: ResourceEditorData<User>) => {
  return {
    ...data,
    // Never loaded: a new user's password, or a new one for a user
    password: '',
  };
};

type UserValues = ReturnType<typeof transform>;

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
      password,
      role,
    };
  });

  protected readonly create = async () => {
    const { email, password, role } = this.fields.serialized.all;
    return await createUser({ email, password, role });
  };

  protected readonly save = async (id: string) => {
    const dirty = this.fields.serialized.dirty;
    if (dirty) {
      const { email, password, role } = dirty;
      // A cleared password keeps the current one
      await saveUser({ id, email, password: password || undefined, role });
    }
  };

  protected readonly destroy = async (id: string) => {
    await deleteUser({ id });
  };
}
