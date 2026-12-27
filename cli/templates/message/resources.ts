import { defineResources, single } from '@ampatspell/tiny/resources/define';
import TablerBalloon from '@ampatspell/tiny/icons/tabler--balloon.svelte';
import { MessageEditor } from './resources/message/message.svelte';
import { getMessage } from './resources/message/message.remote';

export default defineResources(() => ({
  message: single({
    icon: TablerBalloon,
    edit: {
      load: getMessage,
      model: MessageEditor,
    },
  }),
}));
