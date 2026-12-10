<script lang="ts">
  import { files } from '@tiny/backend/files.svelte';
  import { getMessage } from '#tiny/resources/messages/messages.remote.js';

  let message = $derived(await getMessage());
  let label = $derived(message.label);
  let background = $derived(files.asRemote(message.background)?.url);
</script>

<svelte:head>
  <title>{label}</title>
</svelte:head>

<div class="page" style:background-image={background ? `url(${background})` : undefined}>
  <div class="label">{label}</div>
</div>

<style lang="scss">
  .page {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background-size: cover;
    background-position: center;
  }
</style>
