<script lang="ts">
  import { fade } from 'svelte/transition';
  import type { UniversalFile } from '../files.svelte.ts';
  import { url } from '../utils/style';
  import Description from './description.svelte';

  let {
    file,
    variant,
    isBusy,
  }: {
    file: UniversalFile;
    variant: Tiny.Thumbnail;
    isBusy?: boolean;
  } = $props();

  let image = $derived(file.variant.named(variant)?.url);
  let imageUrl = $derived(url(image));
</script>

<div class="content">
  {#if file.isImage}
    <div class="image">
      {#key file.url}
        <div class="content" transition:fade style:--url={imageUrl}></div>
      {/key}
    </div>
  {/if}
  <Description {file} {isBusy} />
</div>

<style lang="scss">
  .content {
    flex: 1;
    display: flex;
    flex-direction: column;
    position: relative;
    > .image {
      flex: 1;
      display: flex;
      flex-direction: column;
      position: relative;
      > .content {
        --padding: 15px;
        position: absolute;
        top: var(--padding);
        left: var(--padding);
        bottom: var(--padding);
        right: var(--padding);
        background: var(--url);
        background-repeat: no-repeat;
        background-position: center;
        background-size: contain;
      }
    }
  }
</style>
