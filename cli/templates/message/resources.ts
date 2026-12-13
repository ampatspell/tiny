import { defineResources, single } from '@ampatspell/tiny/resources/define';
import TablerBalloon from '@ampatspell/tiny/icons/tabler--balloon.svelte';
import { MessageEdit } from './resources/message/message.svelte';
import { getMessage } from './resources/message/message.remote';

export default defineResources(() => ({
  message: single({
    icon: TablerBalloon,
    edit: {
      load: getMessage,
      editor: MessageEdit,
    },
  }),
}));
