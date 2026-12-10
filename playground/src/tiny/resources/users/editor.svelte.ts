import { ResourceEditor } from '@tiny/backend/resources/editor.svelte';
import type { ResourceEditorData } from '@tiny/backend/resources/define';
import { optionalPassword, requiredEmail, requiredPassword } from '@tiny/backend/fields/models/validator.svelte';
import Edit from './edit.svelte';
import { createUser, deleteUser, saveUser, type User } from './users.remote';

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
  readonly component = Edit;
  readonly title = $derived(this.data.email);

  readonly fields = this.define(({ string }) => {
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

    return {
      email,
      password,
    };
  });

  protected readonly create = async () => {
    const { email, password } = this.fields.serialized.all;
    return await createUser({ email, password });
  };

  protected readonly save = async (id: string) => {
    const dirty = this.fields.serialized.dirty;
    if (dirty) {
      const { email, password } = dirty;
      // A cleared password keeps the current one
      await saveUser({ id, email, password: password || undefined });
    }
  };

  protected readonly destroy = async (id: string) => {
    await deleteUser({ id });
  };
}
