import { defineEntities } from '@tiny/admin/entities/define';
import TablerInfoCircle from '@tiny/admin/icons/tabler--info-circle.svelte';
import TablerSun from '@tiny/admin/icons/tabler--sun.svelte';

export default defineEntities(({ list, single }) => [
  list('messages', {
    label: 'Messages',
    icon: TablerInfoCircle,
    title: (row) => row.message,
  }),
  single('settings', {
    label: 'Settings',
    icon: TablerSun,
    defaults: { title: 'Playground' },
  }),
]);
