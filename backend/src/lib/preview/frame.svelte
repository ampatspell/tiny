<script lang="ts">
  import Button from '#lib/button/button.svelte';
  import Icon from '#lib/button/icon.svelte';
  import Input from '#lib/input.svelte';
  import TablerArrowLeft from '#lib/icons/tabler--arrow-left.svelte';
  import TablerArrowRight from '#lib/icons/tabler--arrow-right.svelte';
  import TablerLink from '#lib/icons/tabler--link.svelte';
  import TablerLinkOff from '#lib/icons/tabler--link-off.svelte';
  import TablerRefresh from '#lib/icons/tabler--refresh.svelte';
  import type { Component } from 'svelte';
  import Tooltip from '#lib/floating/tooltip.svelte';
  import { usePreviewFrame, type Preview } from './model.svelte.ts';

  let { preview, isResizing }: { preview: Preview; isResizing: boolean } = $props();

  // svelte-ignore state_referenced_locally
  const frame = usePreviewFrame(preview);
  const src = frame.src;

  let path = $derived(frame.path);
  let canGoBack = $derived(frame.canGoBack);
  let canGoForward = $derived(frame.canGoForward);
  let isFollowing = $derived(preview.isFollowing);
  let follow = $derived.by(() => {
    if (isFollowing) {
      return {
        icon: TablerLink,
        label: 'Following the backend',
      };
    } else {
      return {
        icon: TablerLinkOff,
        label: 'Follow the backend',
      };
    }
  });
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
    <Tooltip label={follow.label}>
      {@render action(follow.icon, preview.toggleFollowing)}
    </Tooltip>
    <div class="path">
      <Input value={path} onEnter={frame.navigate} variant="borderless" />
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
      > .path {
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
