import { defineEntities } from '@tiny/admin/entities/define';
import TablerInfoCircle from '@tiny/admin/icons/tabler--info-circle.svelte';
import TablerSun from '@tiny/admin/icons/tabler--sun.svelte';
import EditMessage from './edit/messages.svelte';
import EditSettings from './edit/settings.svelte';

export default defineEntities(({ list, single }) => [
  list('messages', {
    label: 'Messages',
    icon: TablerInfoCircle,
    edit: EditMessage,
    title: (row) => row.message,
  }),
  single('settings', {
    label: 'Settings',
    icon: TablerSun,
    edit: EditSettings,
    defaults: { title: 'Playground' },
  }),
]);
