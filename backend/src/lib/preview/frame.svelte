<script lang="ts">
  import Button from '#lib/button/button.svelte';
  import Icon from '#lib/button/icon.svelte';
  import Input from '#lib/input.svelte';
  import TablerArrowLeft from '#lib/icons/tabler--arrow-left.svelte';
  import TablerArrowRight from '#lib/icons/tabler--arrow-right.svelte';
  import TablerRefresh from '#lib/icons/tabler--refresh.svelte';
  import type { Component } from 'svelte';
  import { usePreviewFrame } from './model.svelte.ts';

  let { src, isResizing }: { src: string; isResizing: boolean } = $props();

  const frame = usePreviewFrame();

  let url = $derived(frame.url);
  let canGoBack = $derived(frame.canGoBack);
  let canGoForward = $derived(frame.canGoForward);
</script>

{#snippet action(icon: Component, onClick: () => void, isDisabled = false)}
  <Button variant="link" {onClick} {isDisabled}>
    <Icon {icon} />
  </Button>
{/snippet}

<div class="frame" class:resizing={isResizing}>
  <div class="header">
    {@render action(TablerArrowLeft, frame.back, !canGoBack)}
    {@render action(TablerArrowRight, frame.forward, !canGoForward)}
    {@render action(TablerRefresh, frame.reload)}
    <div class="url">
      <Input value={url} onEnter={frame.navigate} variant="borderless" />
    </div>
  </div>
  <iframe bind:this={frame.iframe} {src} title="Public" onload={frame.onLoad}></iframe>
</div>

<style lang="scss">
  .frame {
    flex: 1;
    display: flex;
    flex-direction: column;
    border-radius: 12px;
    overflow: hidden;
    border: 1px solid #eee;
    > .header {
      height: 29px;
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 8px;
      padding: 0 8px;
      > .url {
        flex: 1;
        min-width: 0;
        display: flex;
      }
    }
    > iframe {
      flex: 1;
      width: 100%;
      border: none;
    }
    &.resizing > iframe {
      pointer-events: none;
    }
  }
</style>
