import { ResourceEditor } from '@tiny/admin/resources/editor.svelte';
import Edit from './edit.svelte';
import type { Settings } from './settings.remote';

export class SettingsEdit extends ResourceEditor<Settings> {
  readonly editor = Edit;
  readonly fields = this.define(({ string }) => ({
    title: string('title'),
  }));
}
