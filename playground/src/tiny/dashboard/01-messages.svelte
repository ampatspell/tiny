<script lang="ts" module>
  export const resource = 'messages';
</script>

<script lang="ts">
  import { getMessages } from '../messages/messages.remote';

  let messages = $derived(await getMessages());
</script>

{messages.length} messages
