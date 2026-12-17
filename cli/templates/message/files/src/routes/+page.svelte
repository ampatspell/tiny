<script lang="ts">
  import { files } from '@ampatspell/tiny/files.svelte';
  import { url } from '@ampatspell/tiny/utils/style';
  import { getMessage } from '#tiny/resources/message/message.remote.js';

  let message = $derived(await getMessage());
  let label = $derived(message.label);
  let textColor = $derived(message.textColor);
  let variant = $derived(files.asRemote(message.background)?.variant.named('2048x2048'));
  let background = $derived(url(variant?.url));
</script>

<svelte:head>
  <title>{label}</title>
</svelte:head>

<div class="page" style:--background={background} style:--text-color={textColor}>
  <div class="label">{label}</div>
</div>

<style lang="scss">
  .page {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    &::before {
      content: '';
      position: absolute;
      inset: 0;
      z-index: -1;
      background-image: var(--background, none);
      background-size: cover;
      background-position: center;
      transform: scale(1.2);
    }
    > .label {
      padding: 50px;
      font-size: 18px;
      text-align: center;
      color: var(--text-color);
    }
  }
</style>
