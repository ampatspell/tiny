<script lang="ts">
  import Center from '@ampatspell/tiny/center.svelte';
  import Markdown from '@ampatspell/tiny/markdown/markdown.svelte';
  import { getMessage } from '#tiny/resources/message/message.remote.js';

  // The admin's dashboard, in place of its placeholder: the site's message, as the site shows it
  let message = $derived(await getMessage());
</script>

{#if message}
  <Center>
    <div class="message">
      <Markdown source={message.label} variant="message" />
    </div>
  </Center>
{/if}

<style lang="scss">
  .message {
    font-size: var(--tiny-font-size-medium);
    padding: 15px;
  }
</style>
