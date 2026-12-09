import { defineEntities } from '@tiny/admin/entities/define';
import TablerInfoCircle from '@tiny/admin/icons/tabler--info-circle.svelte';
import TablerSun from '@tiny/admin/icons/tabler--sun.svelte';
import { MessagesEdit } from './edit/messages/editor.svelte';
import MessageItem from './edit/messages/item.svelte';
import { deleteMessage, getMessage, getMessages, saveMessage } from './edit/messages/messages.remote';
import { SettingsEdit } from './edit/settings/editor.svelte';
import { getSettings, saveSettings } from './edit/settings/settings.remote';

export default defineEntities(({ list, single }) => [
  list('messages', {
    label: 'Messages',
    icon: TablerInfoCircle,
    list: {
      load: getMessages,
      component: MessageItem,
    },
    edit: {
      load: getMessage,
      component: MessagesEdit,
      save: saveMessage,
      delete: deleteMessage,
    },
  }),
  single('settings', {
    icon: TablerSun,
    edit: {
      load: getSettings,
      component: SettingsEdit,
      save: saveSettings,
    },
  }),
]);
