import { EntityEditor } from '@tiny/admin/entities/editor.svelte';
import Edit from './edit.svelte';
import { resolve } from '$app/paths';

export class SettingsEdit extends EntityEditor<'settings'> {
  readonly component = Edit;

  // TODO: remove
  readonly admin = resolve('/_admin/(nav)/[entity]', { entity: 'settings' });

  readonly fields = this.define(() => ({}));

  readonly save = async () => {};
}
