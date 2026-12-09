import { EntityEditor } from '@tiny/admin/entities/editor.svelte';
import Edit from './edit.svelte';

export class SettingsEdit extends EntityEditor<'settings'> {
  readonly component = Edit;
  readonly fields = this.define(() => ({}));
  readonly save = async () => {};
}
