<script lang="ts">
  import Center from '@ampatspell/tiny/center.svelte';
  import { getMessage } from '#tiny/resources/message/message.remote.js';

  // The admin's dashboard, in place of its placeholder: the site's message, as the index page shows it
  let message = $derived(await getMessage());
</script>

{#if message}
  <Center>
    <div class="message">{message.label}</div>
  </Center>
{/if}

<style lang="scss">
  .message {
    font-size: var(--tiny-font-size-medium);
  }
</style>
