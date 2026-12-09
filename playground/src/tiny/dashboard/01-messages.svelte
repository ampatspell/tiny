<script lang="ts">
  import { getMessages } from '../messages/messages.remote';

  let messages = $derived(await getMessages());
</script>

{messages.length} messages
