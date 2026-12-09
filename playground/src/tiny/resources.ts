import { defineResources } from '@tiny/admin/resources/define';
import TablerInfoCircle from '@tiny/admin/icons/tabler--info-circle.svelte';
import TablerSun from '@tiny/admin/icons/tabler--sun.svelte';
import { MessagesEdit } from './messages/editor.svelte';
import MessageItem from './messages/item.svelte';
import { deleteMessage, getMessage, getMessages, saveMessage } from './messages/messages.remote';
import { SettingsEdit } from './settings/editor.svelte';
import { getSettings, saveSettings } from './settings/settings.remote';

export default defineResources(({ list, single }) => [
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
