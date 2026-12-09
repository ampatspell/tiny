import { EntityEditor } from '@tiny/admin/entities/editor.svelte';
import Edit from './edit.svelte';
import type { Settings } from './settings.remote';

export class SettingsEdit extends EntityEditor<Settings> {
  readonly component = Edit;
  readonly fields = this.define(() => ({}));
  readonly save = async () => {};
}
