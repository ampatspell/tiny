import { defineEntities } from '@tiny/admin/entities/define';
import TablerInfoCircle from '@tiny/admin/icons/tabler--info-circle.svelte';
import TablerSun from '@tiny/admin/icons/tabler--sun.svelte';
import { MessagesEdit } from './edit/messages/index.svelte';
import { SettingsEdit } from './edit/settings/index.svelte';

export default defineEntities(({ list, single }) => [
  list('messages', {
    label: 'Messages',
    icon: TablerInfoCircle,
    edit: MessagesEdit,
    title: (row) => row.message,
  }),
  single('settings', {
    label: 'Settings',
    icon: TablerSun,
    edit: SettingsEdit,
    defaults: { title: 'Playground' },
  }),
]);
